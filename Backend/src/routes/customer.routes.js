import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import {
    getCustomers,
    getCustomerById,
    createCustomer,
    updateCustomer,
    deleteCustomer,
} from "../controllers/customer.controller.js";

const router = Router();

const createCustomerSchema = z.object({
    name: z.string().trim().min(2, "Name must be at least 2 characters"),
    email: z.string().trim().email("Valid email is required"),
    phone: z.string().trim().optional(),
    address: z.string().trim().optional(),
});

const updateCustomerSchema = createCustomerSchema.partial();

router.use(requireAuth);

router.get("/", getCustomers);
router.get("/:id", getCustomerById);
router.post("/", validateBody(createCustomerSchema), createCustomer);
router.put("/:id", validateBody(updateCustomerSchema), updateCustomer);
router.delete("/:id", deleteCustomer);

export default router;