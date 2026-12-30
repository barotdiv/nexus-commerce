import { supabaseAdmin } from "../config/supabase.js"

export async function requireAuth(req, res, next) {
    try {
        const authHeader = req.headers.authorization

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Missing or invalid Authorization header",
            })
        }

        const token = authHeader.slice(7).trim()

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Access token is required",
            })
        }

        const { data, error } = await supabaseAdmin.auth.getUser(token)

        if (error) {
            if (error.status === 0 || error.name === "AuthRetryableFetchError") {
                console.error("Supabase auth request failed:", error.message)
                return res.status(503).json({
                    success: false,
                    message: "Authentication service unavailable. Check DNS/network access to Supabase.",
                })
            }

            return res.status(401).json({
                success: false,
                message: "Invalid or expired token",
            })
        }

        if (!data?.user) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired token",
            })
        }

        req.user = data.user
        next()
    } catch (error) {
        return next(error)
    }
}

export function requireAdmin(req, res, next) {
    const role = req.user?.app_metadata?.role;

    if (role !== "admin") {
        return res.status(403).json({
            success: false,
            message: "Forbidden: admin access required",
        });
    }

    return next();
}