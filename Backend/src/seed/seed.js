import "dotenv/config"
import mongoose from "mongoose"
import { connectDB } from "../config/db.js"
import { Product } from "../models/Product.js"
import { Customer } from "../models/Customer.js"
import { Order } from "../models/Order.js"

const sampleProducts = [
    { name: "Wireless Headphones Pro", sku: "AUD-101", category: "Electronics", price: 199, stock: 34, status: "active" },
    { name: "Mechanical Keyboard", sku: "KEY-204", category: "Electronics", price: 129, stock: 18, status: "active" },
    { name: "4K USB-C Monitor", sku: "MON-309", category: "Electronics", price: 449, stock: 9, status: "active" },
    { name: "Ergonomic Desk Chair", sku: "FUR-112", category: "Furniture", price: 320, stock: 6, status: "active" },
    { name: "Minimalist Desk Lamp", sku: "FUR-218", category: "Furniture", price: 65, stock: 42, status: "active" },
    { name: "Leather Laptop Sleeve", sku: "ACC-401", category: "Accessories", price: 54, stock: 27, status: "active" },
    { name: "Stainless Water Bottle", sku: "LIF-503", category: "Lifestyle", price: 32, stock: 60, status: "active" },
    { name: "Smart Fitness Watch", sku: "WRB-607", category: "Wearables", price: 249, stock: 0, status: "out_of_stock" },
    { name: "Portable SSD 1TB", sku: "STR-710", category: "Electronics", price: 110, stock: 22, status: "active" },
    { name: "Noise-Canceling Earbuds", sku: "AUD-815", category: "Electronics", price: 149, stock: 15, status: "draft" },
];

const sampleCustomers = [
    { name: "Alex Morgan", email: "alex.morgan@example.com", phone: "555-0101", address: "Austin, TX" },
    { name: "Sarah Wilson", email: "sarah.wilson@example.com", phone: "555-0102", address: "Seattle, WA" },
    { name: "John Smith", email: "john.smith@example.com", phone: "555-0103", address: "Chicago, IL" },
    { name: "Priya Patel", email: "priya.patel@example.com", phone: "555-0104", address: "San Jose, CA" },
    { name: "David Kim", email: "david.kim@example.com", phone: "555-0105", address: "New York, NY" },
    { name: "Emily Davis", email: "emily.davis@example.com", phone: "555-0106", address: "Denver, CO" },
    { name: "Lucas Brown", email: "lucas.brown@example.com", phone: "555-0107", address: "Boston, MA" },
    { name: "Maya Chen", email: "maya.chen@example.com", phone: "555-0108", address: "Portland, OR" },
];

function buildDateInMonth(year, monthIndex, day) {
    const now = new Date()
    const safeDay = year === now.getFullYear() && monthIndex === now.getMonth() ? Math.min(day, Math.max(1, now.getDate())) : day
    return new Date(year, monthIndex, safeDay, 12, 0, 0)
}

async function seedDatabase() {
    if (process.env.NODE_ENV === "production") {
        throw new Error("Refusing to run seed script in production mode.")
    }
    await connectDB()

    await Promise.all([
        Order.deleteMany({}),
        Product.deleteMany({}),
        Customer.deleteMany({}),
    ])
    const products = await Product.insertMany(sampleProducts)
    const customers = await Customer.insertMany(sampleCustomers)

    const year = new Date().getFullYear()
    const currentMonth = new Date().getMonth()
    const statuses = ["delivered", "delivered", "shipped", "paid", "pending", "refunded"]
    const methods = ["card", "upi", "bank_transfer", "cod"]

    const ordersToInsert = []
    let counter = 1001

    for (let month = 0; month <= currentMonth; month++) {
        for (let j = 0; j < 2; j++) {
            const customer = customers[(month + j * 3) % customers.length]
            const p1 = products[(month * 2 + j) % (products.length - 1)]
            const p2 = products[(month + j + 3) % (products.length - 1)]

            const items = [
                {
                    product: p1._id,
                    name: p1.name,
                    price: p1.price,
                    quantity: (j % 2) + 1,
                },
                {
                    product: p2._id,
                    name: p2.name,
                    price: p2.price,
                    quantity: 1,
                },
            ]
            const totalAmount = items.reduce(
                (sum, item) => sum + item.price * item.quantity,
                0
            )
            const createdAt = buildDateInMonth(year, month, j === 0 ? 6 : 19)

            ordersToInsert.push({
                orderNumber: `ORD-${year}-${counter++}`,
                customer: customer._id,
                items,
                totalAmount,
                status: statuses[(month + j) % statuses.length],
                paymentMethod: methods[(month + j) % methods.length],
                createdAt,
                updatedAt: createdAt,
            })
        }
    }
    await Order.insertMany(ordersToInsert)

    console.log(
        `Seeded ${products.length} products, ${customers.length} customers, and ${ordersToInsert.length} orders.`
    )
}

seedDatabase()
    .catch((error) => {
        console.error("Seed failed:", error.message)
        process.exitCode = 1
    })
    .finally(async () => {
        await mongoose.disconnect()
    })