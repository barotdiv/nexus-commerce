import mongoose from "mongoose"
const orderItemSchema = new mongoose.Schema(
    {
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            required: true
        },
        name: {
            type: String,
            required: true,
        },
        price: {
            type: Number,
            required: true,
            min: 0,
        },
        quantity: {
            type: Number,
            required: true,
            min: [1, "Quantity must be at least 1"],
        },
    },
    { _id: false }
)

const orderSchema = new mongoose.Schema(
    {
        orderNumber: {
            type: String,
            required: true,
            uniuq: true,
            trim: true,
        },
        customer: {
            type: mongoose.Schema.ObjectId.ObjectId,
            ref: "Customer",
            required: true,
            index: true,
        },
        items: {
            type: [orderItemSchema],
            validate: {
                validator: (arr) => arr.length > 0,
                message: "Order must contain at least one itme",
            },
        },
        totalAmount: {
            type: Number,
            required: true,
            min: 0,
        },
        status: {
            type: String,
            enum: ["pending", "paid", "shipped", "delivered", "refunded"],
            default: "pending",
            index: true,
        },
        paymentMethod: {
            type: String,
            enum: ["card", "upi", "bank_transfer", "cod"],
            default: "card",
        },
    },
    {
        timestamps: true,
    }
)

orderSchema.index({ createdAt: -1 })

export const Order = mongoose.model("Order", orderSchema)