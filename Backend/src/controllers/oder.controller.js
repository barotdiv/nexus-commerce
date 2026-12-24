import mongoose from "mongoose";
import { Order } from "../models/Order.js";
import { Product } from "../models/Product.js";
import { Customer } from "../models/Customer.js";

function generateOrderNumber() {
    const year = new Date().getFullYear();
    const timePart = Date.now().toString().slice(-6);
    const randPart = Math.floor(Math.random() * 1000)
        .toString()
        .padStart(3, "0");
    return `ORD-${year}-${timePart}-${randPart}`;
}

function mergeDuplicateItems(items) {
    const map = new Map();
    for (const item of items) {
        const existing = map.get(item.productId) || 0;
        map.set(item.productId, existing + item.quantity);
    }
    return Array.from(map, ([productId, quantity]) => ({ productId, quantity }));
}

async function restoreStock(items) {
    for (const item of items) {
        const updated = await Product.findByIdAndUpdate(
            item.product,
            { $inc: { stock: item.quantity } },
            { returnDocument: "after" }
        );

        if (updated && updated.status === "out_of_stock" && updated.stock > 0) {
            updated.status = "active";
            await updated.save();
        }
    }
}

export async function getOrders(req, res, next) {
    try {
        const { status, search } = req.query;
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

        const filter = {};

        if (status && status !== "all") {
            filter.status = status;
        }

        if (search && search.trim()) {
            const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            filter.orderNumber = new RegExp(escaped, "i");
        }

        const skip = (page - 1) * limit;

        const [orders, total] = await Promise.all([
            Order.find(filter)
                .populate("customer", "name email")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),
            Order.countDocuments(filter),
        ]);

        return res.status(200).json({
            success: true,
            data: orders,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit) || 1,
            },
        });
    } catch (error) {
        return next(error);
    }
}

export async function getOrderById(req, res, next) {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({ success: false, message: "Invalid order ID" });
        }

        const order = await Order.findById(id).populate(
            "customer",
            "name email phone address"
        );

        if (!order) {
            return res.status(404).json({ success: false, message: "Order not found" });
        }

        return res.status(200).json({ success: true, data: order });
    } catch (error) {
        return next(error);
    }
}

export async function createOrder(req, res, next) {
    const decrementedItems = [];

    try {
        const { customerId, items, paymentMethod, status } = req.body;

        if (!mongoose.isValidObjectId(customerId)) {
            return res.status(400).json({ success: false, message: "Invalid customer ID" });
        }

        const customerExists = await Customer.exists({ _id: customerId });
        if (!customerExists) {
            return res.status(404).json({ success: false, message: "Customer not found" });
        }

        const mergedItems = mergeDuplicateItems(items);

        // Validate all product IDs before touching stock
        for (const item of mergedItems) {
            if (!mongoose.isValidObjectId(item.productId)) {
                return res.status(400).json({
                    success: false,
                    message: `Invalid product ID: ${item.productId}`,
                });
            }
        }

        const orderItems = [];
        let totalAmount = 0;

        // Atomically decrement stock and build trusted price snapshots from DB
        for (const item of mergedItems) {
            const updatedProduct = await Product.findOneAndUpdate(
                { _id: item.productId, stock: { $gte: item.quantity } },
                { $inc: { stock: -item.quantity } },
                { returnDocument: "after" }
            );

            if (!updatedProduct) {
                const exists = await Product.exists({ _id: item.productId });
                await restoreStock(decrementedItems);

                return res.status(exists ? 409 : 404).json({
                    success: false,
                    message: exists
                        ? "Insufficient stock for one or more products"
                        : `Product not found: ${item.productId}`,
                });
            }

            decrementedItems.push({
                product: updatedProduct._id,
                quantity: item.quantity,
            });

            if (updatedProduct.status === "active" && updatedProduct.stock === 0) {
                updatedProduct.status = "out_of_stock";
                await updatedProduct.save();
            }

            orderItems.push({
                product: updatedProduct._id,
                name: updatedProduct.name,
                price: updatedProduct.price,
                quantity: item.quantity,
            });

            totalAmount += updatedProduct.price * item.quantity;
        }

        const order = await Order.create({
            orderNumber: generateOrderNumber(),
            customer: customerId,
            items: orderItems,
            totalAmount: Number(totalAmount.toFixed(2)),
            paymentMethod: paymentMethod || "card",
            status: status || "pending",
        });

        const populatedOrder = await order.populate("customer", "name email");

        return res.status(201).json({ success: true, data: populatedOrder });
    } catch (error) {
        if (decrementedItems.length > 0) {
            await restoreStock(decrementedItems);
        }
        return next(error);
    }
}

export async function updateOrderStatus(req, res, next) {
    try {
        const { id } = req.params;
        const { status: nextStatus } = req.body;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({ success: false, message: "Invalid order ID" });
        }

        const order = await Order.findById(id);
        if (!order) {
            return res.status(404).json({ success: false, message: "Order not found" });
        }

        const previousStatus = order.status;

        if (previousStatus === nextStatus) {
            return res.status(200).json({ success: true, data: order });
        }

        // Prevent casually re-activating a refunded order without re-checking stock
        if (previousStatus === "refunded" && nextStatus !== "refunded") {
            return res.status(400).json({
                success: false,
                message: "Refunded orders cannot be reopened. Create a new order instead.",
            });
        }

        order.status = nextStatus;
        await order.save();

        if (nextStatus === "refunded") {
            await restoreStock(order.items);
        }

        return res.status(200).json({ success: true, data: order });
    } catch (error) {
        return next(error);
    }
}

export async function deleteOrder(req, res, next) {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({ success: false, message: "Invalid order ID" });
        }

        const order = await Order.findByIdAndDelete(id);

        if (!order) {
            return res.status(404).json({ success: false, message: "Order not found" });
        }

        if (order.status !== "refunded") {
            await restoreStock(order.items);
        }

        return res.status(200).json({
            success: true,
            message: "Order deleted",
        });
    } catch (error) {
        return next(error);
    }
}