import { motion } from "motion/react";
import { Bell } from "lucide-react";

export default function Topbar({ title, subtitle, userName = "Admin", avatarUrl = "" }) {
    const initial = userName.charAt(0).toUpperCase();

    return (
        <motion.header
            className="topbar glass"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
        >
            <div>
                <h2>{title}</h2>
                <p>{subtitle}</p>
            </div>

            <div className="profile">
                <Bell size={18} />
                {avatarUrl ? (
                    <img src={avatarUrl} alt={userName} className="avatar avatar-img" />
                ) : (
                    <div className="avatar">{initial}</div>
                )}
                <span>{userName}</span>
            </div>
        </motion.header>
    );
}