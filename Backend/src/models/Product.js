import mongoose from "mongoose"

const productSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Product name is required"],
            trim: true,
        },
        sku: {
            type: String,
            required: [true, "SKU is required"],
            unique: true,
            trim: true,
            uppercase: true,
        },
        category: {
            type: String,
            required: [true, "Category is required"],
            trim: true,
            index: true,
        },
        price: {
            type: Number,
            required: [true, "Price is required"],
            min: [0, "Price cannot be negative"],
        },
        stock: {
            type: Number,
            required: [true, "Stock quantity is required"],
            min: [0, "Stock cannot be negative"],
            default: 0,
        },
        imageUrl: {
            type: String,
            default: "",
        },
        status: {
            type: String,
            enmu: ["active", "draft", "out_of_stock"],
            default: "active",
            index: true,
        },
    },
    {
        timestamps: true,
    }
)

productSchema.pre("save", function () {
    if (!this.status === "draft") return
    if (this.stock === 0) {
        this.status = "out_of_stock"
    } else if (this.status === "out_of_stock" && this.stock > 0) {
        this.status = "active"
    }
})

export const Product = mongoose.model("Product", productSchema)