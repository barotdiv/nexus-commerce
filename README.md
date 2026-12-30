# NEXUS. Commerce — Full-Stack Admin Command Center

A dark glassmorphism e-commerce admin dashboard built with **React + Vite**, **Express**, **MongoDB**, and **Supabase (Auth & Storage)**.

## Live Links
- **Live App (Frontend):** https://nexus-commerce-admin.vercel.app
- **API Health Check (Backend):** https://nexus-commerce-ocbt.onrender.com/api/health

> **Note:** The backend runs on Render's free tier, so the first request after inactivity may take ~30–50 seconds to wake up.

## Features
- **Authentication:** Supabase Auth login, persistent sessions, protected routes, and JWT verification on Express.
- **Dashboard Overview:** Real-time revenue, customer, order, and conversion metrics + interactive monthly revenue chart.
- **Products & Inventory:** Search, category/status filters, auto out-of-stock status updates, and Supabase Storage image uploads with rollback cleanup.
- **Customers:** Buyer directory with MongoDB-aggregated order history, total spent, and delete protection.
- **Orders:** Server-calculated order totals, atomic stock updates, live status workflow, and automatic stock restoration on refunds.
- **Analytics & Settings:** Category revenue donut chart, top-selling products, order status breakdown, and live admin profile/avatar updates.

## Tech Stack
- **Frontend:** React, Vite, React Router, Axios, Recharts, Lucide Icons, Motion
- **Backend:** Node.js, Express, Mongoose, Zod, Helmet, Morgan
- **Database & Cloud:** MongoDB Atlas, Supabase Auth & Storage
- **Hosting:** Vercel (Frontend) + Render (Backend)

## Local Setup
1. Clone the repository and install dependencies in both `client/` and `server/`.
2. Copy `server/.env.example` → `server/.env` and `client/.env.example` → `client/.env`, then fill in your MongoDB and Supabase keys.
3. Run `npm run seed` inside `server/` (optional sample data).
4. Start both servers with `npm run dev` in `server/` and `client/`.