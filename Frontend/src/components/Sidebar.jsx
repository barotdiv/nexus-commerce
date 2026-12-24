import { NavLink } from "react-router-dom";
import { motion } from "motion/react";
import {
    LayoutDashboard,
    BarChart3,
    Users,
    Package,
    ShoppingCart,
    Settings,
    LogOut,
} from "lucide-react";

const navItems = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/analytics", label: "Analytics", icon: BarChart3 },
    { to: "/customers", label: "Customers", icon: Users },
    { to: "/products", label: "Products", icon: Package },
    { to: "/orders", label: "Orders", icon: ShoppingCart },
];

export default function Sidebar({ onLogout }) {
    return (
        <motion.aside
            className="sidebar glass"
            initial={{ x: -50, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.6 }}
        >
            <h2 className="logo">
                NEXUS<span>.</span>
            </h2>

            <p className="menu-label">MENU</p>

            <nav>
                {navItems.map(({ to, label, icon: Icon }) => (
                    <NavLink
                        key={to}
                        to={to}
                        className={({ isActive }) => (isActive ? "active" : "")}
                    >
                        <Icon size={18} />
                        <span>{label}</span>
                    </NavLink>
                ))}
            </nav>

            <div className="sidebar-bottom">
                <NavLink
                    to="/settings"
                    className={({ isActive }) => (isActive ? "active" : "")}
                >
                    <Settings size={18} />
                    <span>Settings</span>
                </NavLink>

                <button type="button" onClick={onLogout}>
                    <LogOut size={18} />
                    <span>Logout</span>
                </button>
            </div>
        </motion.aside>
    );
}