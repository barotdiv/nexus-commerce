import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import {
    getOrders,
    getOrderById,
    createOrder,
    updateOrderStatus,
    deleteOrder,
} from "../controllers/order.controller.js";

const router = Router();

const createOrderSchema = z.object({
    customerId: z.string().trim().min(1, "Customer ID is required"),
    items: z
        .array(
            z.object({
                productId: z.string().trim().min(1, "Product ID is required"),
                quantity: z.number().int("Quantity must be a whole number").min(1),
            })
        )
        .min(1, "Order must contain at least one item"),
    paymentMethod: z.enum(["card", "upi", "bank_transfer", "cod"]).optional(),
    status: z.enum(["pending", "paid", "shipped", "delivered"]).optional(),
});

const updateOrderStatusSchema = z.object({
    status: z.enum(["pending", "paid", "shipped", "delivered", "refunded"]),
});

router.use(requireAuth);

router.get("/", getOrders);
router.get("/:id", getOrderById);
router.post("/", validateBody(createOrderSchema), createOrder);
router.patch("/:id/status", validateBody(updateOrderStatusSchema), updateOrderStatus);
router.delete("/:id", deleteOrder);

export default router;