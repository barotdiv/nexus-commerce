import "dotenv/config"
import express from "express"
import cors from "cors"
import helmet from "helmet"
import morgan from "morgan"
import mongoose from "mongoose"
import productRoutes from "./routes/product.routes.js"
import customerRoutes from "./routes/customer.routes.js"
import orderRoutes from "./routes/order.routes.js"
import dashboardRoutes from "./routes/dashboard.routes.js"
import { connectDB } from "./config/db.js"
import { requireAuth } from "./middleware/auth.js"
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js"

const app = express()
const PORT = process.env.PORT || 5000

const allowedOrigins = (
    process.env.CLIENT_URL ||
    "http://localhost:5173,https://nexus-commerce-admin.vercel.app"
)
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean)

// 1. Security & utility middleware
app.use(helmet())
app.use(
    cors({
        origin(origin, callback) {
            if (!origin || allowedOrigins.includes(origin.replace(/\/+$/, ""))) {
                return callback(null, true)
            }
            return callback(new Error(`CORS blocked for origin: ${origin}`))
        },
        credentials: true,
    })
)
app.use(morgan("dev"))
app.use(express.json())

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Nexus Commerce API is running",
    health: "/api/health",
  });
});

// 2. Health check route
app.get("/api/health", (req, res) => {
    const isDbConnected = mongoose.connection.readyState === 1
    res.status(200).json({
        success: true,
        status: "ok",
        database: isDbConnected ? "connected" : "disconnected",
        timestamp: new Date().toISOString(),
    })
})

app.get("/api/auth/me", requireAuth, (req, res) => {
    res.status(200).json({
        success: true,
        user: {
            id: req.user.id,
            email: req.user.email,
            role: req.user.app_metadata?.role || "authenticated",
        },
    })
})

app.use("/api/products", productRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/dashboard", dashboardRoutes);

// 3. Future API routes will be mounted right here 
// 4. Error handling middleware 
app.use(notFoundHandler)
app.use(errorHandler)

// 5. Connect to DB first, then start listening
async function startServer() {
    await connectDB()
    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`)
    })
}

startServer()