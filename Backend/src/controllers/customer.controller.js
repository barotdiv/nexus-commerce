import mongoose from "mongoose"
import { Customer } from "../models/Customer.js"
import { Order } from "../models/Order.js"

function escapeRegex(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

export async function getCustomers(req, res, next) {
    try {
        const { search } = req.query
        const page = Math.max(1, Number(req.query.page) || 1)
        const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10))

        const filter = {}

        if (search && search.trim()) {
            const pattern = new RegExp(escapeRegex(search.trim()), "i")
            filter.$or = [{ name: pattern }, { email: pattern }]
        }
        const skip = (page - 1) * limit

        const [customers, total] = await Promise.all([
            Customer.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
            Customer.countDocuments(filter),
        ])
        return res.status(200).json({
            success: true,
            data: customers,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit) || 1,
            },
        })
    } catch (error) {
        return next(error)
    }
}

export async function getCustomersById(req, res, next) {
    try {
        const { id } = req.params
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({ success: false, message: "Invalid customer ID" })
        }
        const customer = await Customer.findById(id)

        if (!customer) {
            return res.status(404).json({ success: false, message: "Customer not found" })
        }
        const [orders, statsResult] = await Promise.all([
            Order.find({ customer: id }).sort({ createdAt: -1 }),
            Order.aggregate([
                {
                    $match: {
                        customer: new mongoose.Types.ObjectId(id),
                        status: { $ne: "refunded" },
                    },
                },
                {
                    $group: {
                        _id: null,
                        totalOrders: { $sum: 1 },
                        totalSpent: { $sum: "$totalAmount" },
                    },
                },
            ]),
        ])

        const stats = statsResult[0] || { totalOrders: 0, totalSpent: 0 }

        return res.status(200).json({
            success: true,
            data: {
                customer,
                orders,
                stats: {
                    totalOrders: stats.totalOrders,
                    totalSpent: stats.totalSpent,
                },
            },
        })
    } catch (error) {
        return next(error)
    }
}

export async function createCustomer(req, res, next) {
    try {
        const customer = await Customer.create(req.body)
        return res.status(201).json({ success: true, data: customer })
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "A customer with this email already exists",
            })
        }
        return next(error)
    }
}

export async function updateCustomer(req, res, next) {
    try {
        const { id } = req.params
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({ success: false, message: "Invalid customer ID" })
        }
        const customer = await Customer.findByIdAndUpdate(id, req.body, {
            new: true,
            runValidators: true,
        })
        if (!customer) {
            return res.status(404).json({ success: false, message: "Customer not found" })
        }
        return res.status(200).json({ success: true, data: customer })
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "A customer with this email already exists",
            })
        }
        return next(error)
    }
}

export async function deleteCustomer(req, res, next) {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({ success: false, message: "Invalid customer ID" });
        }

        const existingOrderCount = await Order.countDocuments({ customer: id });

        if (existingOrderCount > 0) {
            return res.status(409).json({
                success: false,
                message: "Cannot delete a customer who has existing orders",
            });
        }

        const customer = await Customer.findByIdAndDelete(id);

        if (!customer) {
            return res.status(404).json({ success: false, message: "Customer not found" });
        }

        return res.status(200).json({
            success: true,
            message: "Customer deleted",
        });
    } catch (error) {
        return next(error);
    }
}