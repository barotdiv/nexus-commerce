import mongoose from "mongoose"

const customerSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            reqired: [true, "Cusotmer name is required"],
            trim: true,
        },
        email: {
            type: String,
            required: [true, "EMail is required"],
            unique: true,
            trim: true,
            lowercase: true
        },
        phone: {
            type: String,
            trim: true,
            default: "",
        },
        address: {
            type: String,
            trim: true,
            default: "",
        },
    },
    {
        timestamps: true,
    }
)

export const Customer = mongoose.model("Customer", customerSchema)