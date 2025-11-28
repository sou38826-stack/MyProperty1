import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

const AdminLogin: React.FC = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);
    if (!email || !password) return setError("Email and password required");
    try {
      setLoading(true);
      const res = await fetch("/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      setLoading(false);
      if (!res.ok)
        return setError(
          data && (data.error || data.message)
            ? data.error || data.message
            : "Login failed"
        );
      if (data && (data as any).token) {
        try {
          localStorage.setItem("token", (data as any).token);
          localStorage.setItem("role", "admin");
        } catch (e) {}
      }
      navigate("/admin");
    } catch (err: any) {
      setLoading(false);
      setError(err?.message || "Login failed");
    }
  };

  return (
    <div style={{ maxWidth: 520, margin: "60px auto", padding: 20 }}>
      <div
        style={{
          background: "rgba(0,0,0,0.6)",
          padding: 20,
          borderRadius: 8,
          color: "#fff",
        }}
      >
        <h2 style={{ textAlign: "center" }}>Admin Login</h2>
        {error && (
          <div style={{ color: "#fca5a5", marginBottom: 12 }}>{error}</div>
        )}
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 12 }}>
            <input
              placeholder="Admin email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{
                width: "100%",
                padding: 10,
                borderRadius: 6,
                border: "1px solid rgba(255,255,255,0.12)",
                background: "rgba(255,255,255,0.02)",
                color: "#fff",
              }}
            />
          </div>
          <div style={{ marginBottom: 12 }}>
            <input
              placeholder="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{
                width: "100%",
                padding: 10,
                borderRadius: 6,
                border: "1px solid rgba(255,255,255,0.12)",
                background: "rgba(255,255,255,0.02)",
                color: "#fff",
              }}
            />
          </div>
          <div>
            <button
              type="submit"
              disabled={loading}
              style={{
                width: "100%",
                padding: 10,
                background: "#fb7185",
                color: "#081024",
                border: "none",
                borderRadius: 6,
                fontWeight: 700,
              }}
            >
              {loading ? "Logging in..." : "Login"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AdminLogin;
