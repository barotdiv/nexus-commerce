export function notFoundHandler(req, res, next) {
    res.status(404).json({
        success: false,
        message: `Route not found: ${req.method} ${req.originalUrl}`,
    })
}

export function errorHandler(err, req, res, next) {
    console.error("Server error", err)

    const statusCode = err.statusCode || 500
    const message = process.env.NODE_ENV === "production" && statusCode === 500 ? "Internal server error" : err.message || "Internal server error"

    res.status(statusCode).json({
        success: false,
        message,
    })
}