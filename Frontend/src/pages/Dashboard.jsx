import { useCallback, useEffect, useState } from "react";
import { motion } from "motion/react";
import { DollarSign, Users, ShoppingBag, TrendingUp } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { api } from "../api/client";
import { formatChange, formatCurrency } from "../utils/formatters";
import StatusBadge from "../components/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "../components/StateViews";

const container = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: "easeOut" },
  },
};

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;

  return (
    <div className="chart-tooltip">
      <strong>{label}</strong>
      <p>{formatCurrency(point.revenue)}</p>
      <span className="muted">{point.orders} orders</span>
    </div>
  );
}

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchSummary = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/dashboard/summary");
      setSummary(data.data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load dashboard summary."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  if (loading) return <LoadingState message="Loading dashboard..." />;
  if (error) return <ErrorState message={error} onRetry={fetchSummary} />;

  const { stats, monthlyRevenue, recentActivity } = summary;

  const statCards = [
    {
      title: "Total Revenue",
      value: formatCurrency(stats.totalRevenue.value),
      change: stats.totalRevenue.change,
      icon: DollarSign,
    },
    {
      title: "Total Customers",
      value: stats.totalCustomers.value.toLocaleString(),
      change: stats.totalCustomers.change,
      icon: Users,
    },
    {
      title: "Total Orders",
      value: stats.totalOrders.value.toLocaleString(),
      change: stats.totalOrders.change,
      icon: ShoppingBag,
    },
    {
      title: "Conversion Rate",
      value: `${stats.conversionRate.value}%`,
      change: stats.conversionRate.change,
      icon: TrendingUp,
    },
  ];

  return (
    <>
      <motion.section
        className="stats-grid"
        variants={container}
        initial="hidden"
        animate="visible"
      >
        {statCards.map(({ title, value, change, icon: Icon }) => (
          <motion.div
            key={title}
            className="stat-card glass"
            variants={item}
            whileHover={{ y: -6, scale: 1.02, transition: { duration: 0.2 } }}
          >
            <div className="stat-top">
              <span>{title}</span>
              <span className="stat-icon">
                <Icon size={20} color="#9b8cff" />
              </span>
            </div>

            <h2>{value}</h2>
            <p className={change >= 0 ? "positive" : "negative"}>
              {formatChange(change)}
            </p>
          </motion.div>
        ))}
      </motion.section>

      <section className="content-grid">
        <motion.div
          className="chart-card glass"
          variants={item}
          initial="hidden"
          animate="visible"
        >
          <h3>Revenue Analytics</h3>
          <p className="muted">Monthly revenue overview (paid, shipped & delivered)</p>

          <div className="chart-wrapper">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={monthlyRevenue} margin={{ top: 20, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="nexusBarGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#a58bff" />
                    <stop offset="100%" stopColor="#6151c9" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" vertical={false} />
                <XAxis dataKey="month" stroke="#929bb5" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#929bb5" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.05)" }} />
                <Bar dataKey="revenue" fill="url(#nexusBarGrad)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <motion.div
          className="activity-card glass"
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <h3>Recent Activity</h3>
          <p className="muted">Latest orders</p>

          {recentActivity.length === 0 ? (
            <EmptyState
              title="No orders yet"
              subtitle="Create an order to see live activity here."
            />
          ) : (
            recentActivity.map((order) => (
              <div className="transaction" key={order.id}>
                <div>
                  <strong>{order.customerName}</strong>
                  <p>
                    {order.summary} · <StatusBadge status={order.status} />
                  </p>
                </div>
                <strong className="amount">{formatCurrency(order.amount)}</strong>
              </div>
            ))
          )}
        </motion.div>
      </section>
    </>
  );
}
