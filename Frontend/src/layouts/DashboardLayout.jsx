import { Outlet, useLocation, useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import { useAuth } from "../context/AuthContext";

const pageMeta = {
    "/dashboard": {
        title: "Dashboard Overview",
        subtitle: "Welcome back! Here's your store overview.",
    },
    "/analytics": {
        title: "Analytics",
        subtitle: "Revenue trends, categories, and top products.",
    },
    "/customers": {
        title: "Customers",
        subtitle: "Manage buyers and view order histories.",
    },
    "/products": {
        title: "Products",
        subtitle: "Manage inventory, pricing, and product images.",
    },
    "/orders": {
        title: "Orders",
        subtitle: "Track orders, payments, and fulfillment status.",
    },
    "/settings": {
        title: "Settings",
        subtitle: "Manage your admin profile and preferences.",
    },
};

export default function DashboardLayout() {
    const { user, signOut } = useAuth()
    const navigate = useNavigate()

    const displayName = user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Admin"
    const avatarUrl = user?.user_metadata?.avatar_url || "";
    async function handleLogout() {
        await signOut()
        navigate("/login", { replace: true })
    }

    const { pathname } = useLocation();
    const meta = pageMeta[pathname] || pageMeta["/dashboard"];

    return (
        <div className="dashboard">
            <Sidebar onLogout={handleLogout} />

            <main className="main">
                <Topbar title={meta.title} subtitle={meta.subtitle} userName={displayName} avatarUrl={avatarUrl} />
                <Outlet />
            </main>
        </div>
    );
}