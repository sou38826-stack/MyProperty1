import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import adminIcon from "../images/admin-icon-trendy-design-style-isolated-white-background-vector-simple-modern-flat-symbol-web-site-mobile-logo-app-135742404.webp";

const AdminLogin: React.FC = () => {
  const [email, setEmail] = useState("admin@example.com");
  const [password, setPassword] = useState("12345");
  const [error, setError] = useState<string>("");
  const [token, setToken] = useState<string>("");
  const navigate = useNavigate();

  const API_BASE =
    (import.meta as any).env?.VITE_API_URL || "http://localhost:5000";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      const res = await fetch(`${API_BASE}/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Login failed");
        return;
      }
      const t = data.token;
      setToken(t);
      localStorage.setItem("token", t);
      localStorage.setItem("role", "admin");
      navigate("/admin");
    } catch (err) {
      setError("Network error");
    }
  }

  const styles: { [k: string]: React.CSSProperties } = {
    page: {
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      backgroundSize: "cover",
      backgroundPosition: "center",
      padding: "2rem",
      position: "relative",
    },
    pageOverlay: {
      position: "absolute",
      inset: 0,
      background: "rgba(8,10,22,0.45)",
      zIndex: 0,
    },
    card: {
      width: "100%",
      maxWidth: 920,
      height: 520,
      display: "flex",
      borderRadius: 12,
      overflow: "hidden",
      boxShadow: "0 12px 50px rgba(2,6,23,0.45)",
      background: "rgba(255,255,255,0.95)",
      position: "relative",
      zIndex: 2,
    },
    left: {
      flex: 1,
      backgroundImage: `url(${adminIcon})`,
      backgroundSize: "cover",
      backgroundPosition: "center",
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      padding: "2rem",
      color: "#fff",
    },
    brandingTitle: { fontSize: 28, fontWeight: 700, marginBottom: 12 },
    brandingText: {
      color: "rgba(255,255,255,0.9)",
      maxWidth: 320,
      lineHeight: 1.4,
    },
    right: {
      flex: 1,
      padding: "2.25rem",
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      background: "linear-gradient(180deg,#ffffff,#fbfbfb)",
    },
    header: {
      textAlign: "left",
      marginBottom: "1rem",
      fontSize: "1.5rem",
      fontWeight: 700,
      color: "#0f172a",
    },
    field: {
      marginBottom: "0.75rem",
      display: "flex",
      flexDirection: "column",
    },
    label: { marginBottom: 6, fontSize: "0.9rem", color: "#334155" },
    input: {
      padding: "0.75rem 1rem",
      fontSize: "1rem",
      borderRadius: 6,
      border: "1px solid #e6eef6",
      outline: "none",
      background: "#fff",
      boxSizing: "border-box",
    },
    error: { color: "#b91c1c", marginBottom: "0.75rem", textAlign: "center" },
    btn: {
      width: "100%",
      padding: "0.75rem",
      background: "#06b6d4",
      color: "#fff",
      border: "none",
      borderRadius: 8,
      cursor: "pointer",
      fontWeight: 600,
      fontSize: "1rem",
    },
    smallText: { marginTop: 12, fontSize: 14, color: "#475569" },
  };

  return (
    <div style={styles.page}>
      <div style={styles.pageOverlay} aria-hidden="true" />
      <div style={styles.card} role="main" aria-label="Admin login card">
        <div style={styles.left}>
          <div
            style={{
              maxWidth: 420,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 18,
            }}
          ></div>
        </div>

        <div style={styles.right}>
          <h2 style={styles.header}>Login</h2>
          {error && <div style={styles.error}>{error}</div>}
          <form onSubmit={handleSubmit}>
            <div style={styles.field}>
              <label htmlFor="admin-email" style={styles.label}>
                Email
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={styles.input}
                required
              />
            </div>

            <div style={styles.field}>
              <label htmlFor="admin-password" style={styles.label}>
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={styles.input}
                required
              />
            </div>

            <div style={{ marginTop: "1rem" }}>
              <button type="submit" style={styles.btn}>
                Login as Admin
              </button>
            </div>

            <div style={styles.smallText}>
              New admin user? Contact the system administrator to create an
              account.
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
