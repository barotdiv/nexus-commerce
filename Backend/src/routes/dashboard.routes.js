import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import {
    getDashboardSummary,
    getAnalytics,
} from "../controllers/dashboard.controller.js";

const router = Router();

router.use(requireAuth);

router.get("/summary", getDashboardSummary);
router.get("/analytics", getAnalytics);

export default router;