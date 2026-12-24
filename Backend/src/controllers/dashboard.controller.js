import { Order } from "../models/Order.js";
import { Customer } from "../models/Customer.js";

const REVENUE_STATUSES = ["paid", "shipped", "delivered"];
const MONTH_LABELS = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function calcPercentChange(current, previous) {
    if (previous === 0) {
        return current > 0 ? 100 : 0;
    }
    return Number((((current - previous) / previous) * 100).toFixed(1));
}

export async function getDashboardSummary(req, res, next) {
    try {
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth();

        const startOfYear = new Date(year, 0, 1);
        const startOfCurrentMonth = new Date(year, month, 1);
        const startOfPrevMonth = new Date(year, month - 1, 1);

        const [
            revenueAgg,
            totalCustomers,
            customersThisMonth,
            customersPrevMonth,
            totalOrders,
            ordersThisMonth,
            ordersPrevMonth,
            completedOrders,
            revenueThisMonthAgg,
            revenuePrevMonthAgg,
            monthlyRevenueAgg,
            recentOrders,
        ] = await Promise.all([
            Order.aggregate([
                { $match: { status: { $in: REVENUE_STATUSES } } },
                { $group: { _id: null, total: { $sum: "$totalAmount" } } },
            ]),
            Customer.countDocuments(),
            Customer.countDocuments({ createdAt: { $gte: startOfCurrentMonth } }),
            Customer.countDocuments({
                createdAt: { $gte: startOfPrevMonth, $lt: startOfCurrentMonth },
            }),
            Order.countDocuments(),
            Order.countDocuments({ createdAt: { $gte: startOfCurrentMonth } }),
            Order.countDocuments({
                createdAt: { $gte: startOfPrevMonth, $lt: startOfCurrentMonth },
            }),
            Order.countDocuments({ status: { $in: REVENUE_STATUSES } }),
            Order.aggregate([
                {
                    $match: {
                        status: { $in: REVENUE_STATUSES },
                        createdAt: { $gte: startOfCurrentMonth },
                    },
                },
                { $group: { _id: null, total: { $sum: "$totalAmount" } } },
            ]),
            Order.aggregate([
                {
                    $match: {
                        status: { $in: REVENUE_STATUSES },
                        createdAt: { $gte: startOfPrevMonth, $lt: startOfCurrentMonth },
                    },
                },
                { $group: { _id: null, total: { $sum: "$totalAmount" } } },
            ]),
            Order.aggregate([
                {
                    $match: {
                        status: { $in: REVENUE_STATUSES },
                        createdAt: { $gte: startOfYear },
                    },
                },
                {
                    $group: {
                        _id: { $month: "$createdAt" },
                        revenue: { $sum: "$totalAmount" },
                        orders: { $sum: 1 },
                    },
                },
            ]),
            Order.find()
                .populate("customer", "name")
                .sort({ createdAt: -1 })
                .limit(5),
        ]);

        const totalRevenue = revenueAgg[0]?.total || 0;
        const revThisMonth = revenueThisMonthAgg[0]?.total || 0;
        const revPrevMonth = revenuePrevMonthAgg[0]?.total || 0;

        const conversionRate =
            totalOrders > 0
                ? Number(((completedOrders / totalOrders) * 100).toFixed(2))
                : 0;

        // MongoDB $month returns 1 (Jan) through 12 (Dec)
        const monthlyMap = new Map(
            monthlyRevenueAgg.map((entry) => [entry._id, entry])
        );

        const monthlyRevenue = MONTH_LABELS.map((label, index) => {
            const entry = monthlyMap.get(index + 1);
            return {
                month: label,
                revenue: Number((entry?.revenue || 0).toFixed(2)),
                orders: entry?.orders || 0,
            };
        });

        const recentActivity = recentOrders.map((order) => ({
            id: order._id,
            orderNumber: order.orderNumber,
            customerName: order.customer?.name || "Unknown Customer",
            summary: order.items[0]?.name || order.orderNumber,
            status: order.status,
            amount: order.totalAmount,
            createdAt: order.createdAt,
        }));

        return res.status(200).json({
            success: true,
            data: {
                stats: {
                    totalRevenue: {
                        value: Number(totalRevenue.toFixed(2)),
                        change: calcPercentChange(revThisMonth, revPrevMonth),
                    },
                    totalCustomers: {
                        value: totalCustomers,
                        change: calcPercentChange(customersThisMonth, customersPrevMonth),
                    },
                    totalOrders: {
                        value: totalOrders,
                        change: calcPercentChange(ordersThisMonth, ordersPrevMonth),
                    },
                    conversionRate: {
                        value: conversionRate,
                        change: Number((conversionRate - 0).toFixed(1)),
                    },
                },
                monthlyRevenue,
                recentActivity,
            },
        });
    } catch (error) {
        return next(error);
    }
}

export async function getAnalytics(req, res, next) {
    try {
        const [revenueByCategory, topProducts, ordersByStatus] = await Promise.all([
            Order.aggregate([
                { $match: { status: { $in: REVENUE_STATUSES } } },
                { $unwind: "$items" },
                {
                    $lookup: {
                        from: "products",
                        localField: "items.product",
                        foreignField: "_id",
                        as: "productInfo",
                    },
                },
                {
                    $unwind: {
                        path: "$productInfo",
                        preserveNullAndEmptyArrays: true,
                    },
                },
                {
                    $group: {
                        _id: { $ifNull: ["$productInfo.category", "Uncategorized"] },
                        revenue: {
                            $sum: { $multiply: ["$items.price", "$items.quantity"] },
                        },
                        unitsSold: { $sum: "$items.quantity" },
                    },
                },
                {
                    $project: {
                        _id: 0,
                        category: "$_id",
                        revenue: { $round: ["$revenue", 2] },
                        unitsSold: 1,
                    },
                },
                { $sort: { revenue: -1 } },
            ]),
            Order.aggregate([
                { $match: { status: { $in: REVENUE_STATUSES } } },
                { $unwind: "$items" },
                {
                    $group: {
                        _id: "$items.product",
                        name: { $first: "$items.name" },
                        unitsSold: { $sum: "$items.quantity" },
                        revenue: {
                            $sum: { $multiply: ["$items.price", "$items.quantity"] },
                        },
                    },
                },
                {
                    $project: {
                        _id: 0,
                        productId: "$_id",
                        name: 1,
                        unitsSold: 1,
                        revenue: { $round: ["$revenue", 2] },
                    },
                },
                { $sort: { revenue: -1 } },
                { $limit: 5 },
            ]),
            Order.aggregate([
                {
                    $group: {
                        _id: "$status",
                        count: { $sum: 1 },
                        totalAmount: { $sum: "$totalAmount" },
                    },
                },
                {
                    $project: {
                        _id: 0,
                        status: "$_id",
                        count: 1,
                        totalAmount: { $round: ["$totalAmount", 2] },
                    },
                },
                { $sort: { count: -1 } },
            ]),
        ]);

        return res.status(200).json({
            success: true,
            data: {
                revenueByCategory,
                topProducts,
                ordersByStatus,
            },
        });
    } catch (error) {
        return next(error);
    }
}