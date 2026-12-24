import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { Lock, Mail } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Login() {
    const { user, loading, signIn } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    const redirectTo = location.state?.from?.pathname || "/dashboard";

    // If already logged in, don't show the login form
    if (!loading && user) {
        return <Navigate to={redirectTo} replace />;
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");
        setSubmitting(true);

        try {
            await signIn(email.trim(), password);
            navigate(redirectTo, { replace: true });
        } catch (err) {
            setError(err.message || "Invalid email or password");
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="full-center-screen">
            <motion.div
                className="glass auth-card"
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
            >
                <h2 className="logo auth-logo">
                    NEXUS<span>.</span>
                </h2>
                <p className="muted auth-subtitle">
                    Sign in to manage your store command center.
                </p>

                {error && <div className="error-banner">{error}</div>}

                <form className="auth-form" onSubmit={handleSubmit}>
                    <label className="field">
                        <span>Email</span>
                        <div className="input-wrap">
                            <Mail size={16} />
                            <input
                                type="email"
                                placeholder="admin@nexus.local"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                autoComplete="email"
                            />
                        </div>
                    </label>

                    <label className="field">
                        <span>Password</span>
                        <div className="input-wrap">
                            <Lock size={16} />
                            <input
                                type="password"
                                placeholder="Enter your password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                autoComplete="current-password"
                            />
                        </div>
                    </label>

                    <button
                        type="submit"
                        className="btn-primary"
                        disabled={submitting}
                    >
                        {submitting ? "Signing in..." : "Sign In"}
                    </button>
                </form>
            </motion.div>
        </div>
    );
}