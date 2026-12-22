import { motion } from "motion/react";
import "./App.css";

const stats = [
  { title: "Total Revenue", value: "$24,500", change: "+12.5%", icon: "💰" },
  { title: "Total Users", value: "8,549", change: "+8.2%", icon: "👥" },
  { title: "Total Orders", value: "1,245", change: "+15.3%", icon: "📦" },
  { title: "Conversion Rate", value: "4.85%", change: "+2.4%", icon: "📈" },
];

const transactions = [
  { name: "Alex Morgan", type: "Premium Plan", amount: "$250" },
  { name: "Sarah Wilson", type: "Basic Plan", amount: "$120" },
  { name: "John Smith", type: "Pro Plan", amount: "$450" },
];

const bars = [45, 70, 50, 90, 65, 80, 55, 100, 75, 60, 85, 95];

const container = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.12 }
  }
};

const item = {
  hidden: { opacity: 0, y: 25 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: "easeOut" }
  }
};

function App() {
  return (
    <div className="dashboard">

      {/* Sidebar */}
      <motion.aside
        className="sidebar glass"
        initial={{ x: -50, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.6 }}
      >
        <h2 className="logo">NEXUS<span>.</span></h2>

        <p className="menu-label">MENU</p>

        <nav>
          <a className="active">▦ Dashboard</a>
          <a>📊 Analytics</a>
          <a>👥 Customers</a>
          <a>📦 Products</a>
          <a>💳 Transactions</a>
        </nav>

        <div className="sidebar-bottom">
          <a>⚙ Settings</a>
          <a>↪ Logout</a>
        </div>
      </motion.aside>

      {/* Main content */}
      <main className="main">

        <motion.header
          className="topbar glass"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div>
            <h2>Dashboard Overview</h2>
            <p>Welcome back! Here's your business overview.</p>
          </div>

          <div className="profile">
            <span>🔔</span>
            <div className="avatar">D</div>
            <span>Admin</span>
          </div>
        </motion.header>

        {/* Statistics */}
        <motion.section
          className="stats-grid"
          variants={container}
          initial="hidden"
          animate="visible"
        >
          {stats.map((stat) => (
            <motion.div
              className="stat-card glass"
              variants={item}
              whileHover={{
                y: -7,
                scale: 1.02,
                transition: { duration: 0.2 }
              }}
              key={stat.title}
            >
              <div className="stat-top">
                <span>{stat.title}</span>
                <span className="stat-icon">{stat.icon}</span>
              </div>

              <h2>{stat.value}</h2>
              <p className="positive">{stat.change} this month</p>
            </motion.div>
          ))}
        </motion.section>

        {/* Analytics */}
        <section className="content-grid">

          <motion.div
            className="chart-card glass"
            variants={item}
            initial="hidden"
            animate="visible"
          >
            <h3>Revenue Analytics</h3>
            <p className="muted">Monthly revenue overview</p>

            <div className="chart">
              {bars.map((height, index) => (
                <motion.div
                  key={index}
                  className="bar"
                  initial={{ height: 0 }}
                  animate={{ height: `${height}%` }}
                  transition={{
                    duration: 0.8,
                    delay: index * 0.06
                  }}
                />
              ))}
            </div>

            <div className="months">
              <span>Jan</span>
              <span>Mar</span>
              <span>May</span>
              <span>Jul</span>
              <span>Sep</span>
              <span>Dec</span>
            </div>
          </motion.div>

          <motion.div
            className="activity-card glass"
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <h3>Recent Activity</h3>
            <p className="muted">Latest transactions</p>

            {transactions.map((transaction, index) => (
              <motion.div
                className="transaction"
                key={transaction.name}
                initial={{ opacity: 0, x: 15 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + index * 0.15 }}
              >
                <div>
                  <strong>{transaction.name}</strong>
                  <p>{transaction.type}</p>
                </div>
                <strong className="amount">
                  {transaction.amount}
                </strong>
              </motion.div>
            ))}
          </motion.div>

        </section>
      </main>
    </div>
  );
}

export default App;

