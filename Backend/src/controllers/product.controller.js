import mongoose from "mongoose"
import { Product } from "../models/Product.js"
import { supabaseAdmin } from "../config/supabase.js"

const STORAGE_BUCKET = "product-images"

function escapeRegex(text) {
    return text.replace(/[.*+?${}()|[\]\\]/g, "\\$&")
}
async function deleteStorageImage(imagePath) {
    if (!imagePath) return

    const { error } = await supabaseAdmin.storage.from(STORAGE_BUCKET).remove([imagePath])

    if (error) {
        console.warn(`Failed to delete image "${imagePath}":`, error.message)
    }
}

export async function getProducts(req, res, next) {
    try {
        const { search, category, status } = req.query
        const page = Math.max(1, Number(req.query.page) || 1)
        const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10))

        const filter = {}

        if (search && search.trim()) {
            const pattern = new RegExp(escapeRegex(search.trim()), "i")
            filter.$or = [{ name: pattern }, { sku: pattern }]
        }

        if (category && category !== "all") {
            filter.category = category
        }

        if (status && status !== "all") {
            filter.status = status
        }
        const skip = (page - 1) * limit

        const [products, total] = await Promise.all([
            (await Product.find(filter)).sort({ createdAt: -1 }).skpi(skip).limit(limit),
            Product.countDocuments(filter),
        ])
        return res.status(200).json({
            success: true,
            data: products,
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

export async function getProductById(req, res, next) {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({ success: false, message: "Invalid product ID" });
        }

        const product = await Product.findById(id);

        if (!product) {
            return res.status(404).json({ success: false, message: "Product not found" });
        }

        return res.status(200).json({ success: true, data: product });
    } catch (error) {
        return next(error);
    }
}

export async function createProduct(req, res, next) {
    try {
        const product = await Product.create(req.body);
        return res.status(201).json({ success: true, data: product });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "A product with this SKU already exists",
            });
        }
        return next(error);
    }
}

export async function updateProduct(req, res, next) {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({ success: false, message: "Invalid product ID" });
        }

        const product = await Product.findById(id);

        if (!product) {
            return res.status(404).json({ success: false, message: "Product not found" });
        }

        const oldImagePath = product.imagePath;
        const isReplacingImage =
            req.body.imagePath !== undefined && req.body.imagePath !== oldImagePath;

        Object.assign(product, req.body);
        await product.save();

        if (isReplacingImage && oldImagePath) {
            await deleteStorageImage(oldImagePath);
        }

        return res.status(200).json({ success: true, data: product });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "A product with this SKU already exists",
            });
        }
        return next(error);
    }
}

export async function deleteProduct(req, res, next) {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({ success: false, message: "Invalid product ID" });
        }

        const product = await Product.findByIdAndDelete(id);

        if (!product) {
            return res.status(404).json({ success: false, message: "Product not found" });
        }

        await deleteStorageImage(product.imagePath);

        return res.status(200).json({
            success: true,
            message: "Product deleted",
        });
    } catch (error) {
        return next(error);
    }
}