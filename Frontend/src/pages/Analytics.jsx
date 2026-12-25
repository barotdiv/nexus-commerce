import { useCallback, useEffect, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { api } from "../api/client";
import { formatCurrency } from "../utils/formatters";
import StatusBadge from "../components/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "../components/StateViews";

const CHART_COLORS = [
  "#9b8cff",
  "#56d9a0",
  "#7cc4ff",
  "#f6c453",
  "#ff7a8a",
  "#c47aff",
];

function AreaTooltip({ active, payload, label }) {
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

function PieTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;

  return (
    <div className="chart-tooltip">
      <strong>{item.category}</strong>
      <p>{formatCurrency(item.revenue)}</p>
      <span className="muted">{item.unitsSold} units sold</span>
    </div>
  );
}

export default function Analytics() {
  const [analytics, setAnalytics] = useState(null);
  const [monthlyRevenue, setMonthlyRevenue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [analyticsRes, summaryRes] = await Promise.all([
        api.get("/dashboard/analytics"),
        api.get("/dashboard/summary"),
      ]);
      setAnalytics(analyticsRes.data.data);
      setMonthlyRevenue(summaryRes.data.data.monthlyRevenue || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load analytics.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  if (loading) return <LoadingState message="Loading analytics..." />;
  if (error) return <ErrorState message={error} onRetry={fetchAnalytics} />;

  const { revenueByCategory, topProducts, ordersByStatus } = analytics;

  return (
    <div className="analytics-stack">
      {/* 1. Monthly Revenue Trend (Full Width Area Chart) */}
      <section className="glass panel">
        <h3>Monthly Revenue Trend</h3>
        <p className="muted">Completed revenue performance across the current year</p>

        <div className="chart-wrapper">
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={monthlyRevenue} margin={{ top: 20, right: 12, left: -8, bottom: 0 }}>
              <defs>
                <linearGradient id="nexusAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#9b8cff" stopOpacity={0.55} />
                  <stop offset="95%" stopColor="#9b8cff" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" vertical={false} />
              <XAxis dataKey="month" stroke="#929bb5" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="#929bb5" fontSize={11} tickLine={false} axisLine={false} />
              <Tooltip content={<AreaTooltip />} />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#9b8cff"
                strokeWidth={2.5}
                fill="url(#nexusAreaGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* 2. Category Donut + Orders by Status */}
      <section className="analytics-grid">
        <div className="glass panel">
          <h3>Revenue by Category</h3>
          <p className="muted">Share of completed sales per product category</p>

          {revenueByCategory.length === 0 ? (
            <EmptyState
              title="No category sales yet"
              subtitle="Completed orders will appear here."
            />
          ) : (
            <div className="donut-layout">
              <div style={{ width: "100%", height: 240 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={revenueByCategory}
                      dataKey="revenue"
                      nameKey="category"
                      innerRadius={58}
                      outerRadius={90}
                      paddingAngle={3}
                    >
                      {revenueByCategory.map((entry, index) => (
                        <Cell
                          key={entry.category}
                          fill={CHART_COLORS[index % CHART_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip content={<PieTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="pie-legend">
                {revenueByCategory.map((entry, index) => (
                  <div className="legend-row" key={entry.category}>
                    <div className="legend-label">
                      <span
                        className="legend-dot"
                        style={{
                          background: CHART_COLORS[index % CHART_COLORS.length],
                        }}
                      />
                      <span>{entry.category}</span>
                    </div>
                    <strong>{formatCurrency(entry.revenue)}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="glass panel">
          <h3>Orders by Status</h3>
          <p className="muted">Current order pipeline breakdown</p>

          {ordersByStatus.length === 0 ? (
            <EmptyState
              title="No orders yet"
              subtitle="Create an order to see status distribution."
            />
          ) : (
            <div className="status-breakdown-list">
              {ordersByStatus.map((row) => (
                <div className="transaction" key={row.status}>
                  <div>
                    <StatusBadge status={row.status} />
                    <p>{row.count} orders</p>
                  </div>
                  <strong className="amount">
                    {formatCurrency(row.totalAmount)}
                  </strong>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 3. Top 5 Best-Selling Products */}
      <section className="glass panel">
        <h3>Top Selling Products</h3>
        <p className="muted">Ranked by completed revenue</p>

        {topProducts.length === 0 ? (
          <EmptyState
            title="No sales data yet"
            subtitle="Once orders are paid, your best sellers appear here."
          />
        ) : (
          <div style={{ marginTop: 12 }}>
            {topProducts.map((product, index) => (
              <div className="transaction" key={product.productId || product.name}>
                <div className="product-cell">
                  <span className="rank-pill">#{index + 1}</span>
                  <div>
                    <strong>{product.name}</strong>
                    <p>{product.unitsSold} units sold</p>
                  </div>
                </div>
                <strong className="amount">{formatCurrency(product.revenue)}</strong>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
