import { Router } from "express"
import { z } from "zod"
import { requireAuth } from "../middleware/auth.js"
import { validateBody } from "../middleware/validate.js"
import {
    getProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct,
} from "../controllers/product.controller.js"

const router = Router()

const createProductSchema = z.object({
    name: z.string().trim().min(2, "Name must be at least 2 characters"),
    sku: z.string().trim().min(2, "SKU is required"),
    category: z.string().trim().min(2, "Category is required"),
    price: z.number().min(0, "Price cannot be negative"),
    stock: z.number().int("Stock must be a whole number").min(0),
    imageUrl: z.string().url("Invalid image URL").optional().or(z.literal("")),
    imagePath: z.string().optional(),
    status: z.enum(["active", "draft", "out_of_stock"]).optional(),
})

const updateProductSchema = createProductSchema.partial()

router.use(requireAuth)

router.get("/", getProducts)
router.get("/:id", getProductById)
router.post("/", validateBody(createProductSchema), createProduct)
router.put("/:id", validateBody(updateProductSchema), updateProduct)
router.delete("/:id", deleteProduct)

export default router