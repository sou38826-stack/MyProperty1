import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

const Login: React.FC = () => {
  const [name, setName] = useState<string>("");
  const [mobile, setMobile] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const navigate = useNavigate();

  const validMobile = (v: string): boolean =>
    /^[6-9]\d{9}$/.test(String(v || ""));

  const handleMobileChange = (value: string) => {
    let digits = String(value || "")
      .replace(/\D/g, "")
      .slice(0, 10);
    while (digits && !/^[6-9]/.test(digits)) digits = digits.slice(1);
    setMobile(digits);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);
    if (!name || String(name).trim().length < 2)
      return setError("Enter your name");
    if (!validMobile(mobile))
      return setError("Enter valid 10-digit mobile starting with 6/7/8/9");
    try {
      setLoading(true);
      const res = await fetch("/api/users/login-by-name", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(name).trim(),
          mobile,
        }),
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
        } catch (e) {}
      }
      if (data && (data as any).user) {
        try {
          localStorage.setItem("user", JSON.stringify((data as any).user));
        } catch (e) {}
      }
      window.dispatchEvent(new Event("authChange"));
      navigate("/dashboard");
    } catch (err: any) {
      setLoading(false);
      setError(err?.message || "Login failed");
    }
  };

  return (
    <div
      style={{
        maxWidth: 520,
        margin: "40px auto",
        padding: 20,
        background: "rgba(255,255,255,0.95)",
        borderRadius: 8,
      }}
    >
      <h2 style={{ marginTop: 0 }}>Login</h2>
      {error && (
        <div style={{ color: "#b91c1c", marginBottom: 8 }}>{error}</div>
      )}
      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: 12 }}>
          <label style={{ display: "block", marginBottom: 6 }}>Name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            style={{ padding: 8, width: "100%", boxSizing: "border-box" }}
          />
        </div>
        <div style={{ marginBottom: 12 }}>
          <label style={{ display: "block", marginBottom: 6 }}>
            Mobile number
          </label>
          <input
            value={mobile}
            onChange={(e) => handleMobileChange(e.target.value)}
            placeholder="10-digit mobile"
            style={{ padding: 8, width: "100%", boxSizing: "border-box" }}
          />
          <div
            style={{
              marginTop: 6,
              fontSize: 13,
              color: validMobile(mobile) ? "#065f46" : "#6b7280",
            }}
          >
            {validMobile(mobile)
              ? "Mobile looks good"
              : "Enter 10-digit number starting with 6/7/8/9"}
          </div>
        </div>
        <div>
          <button
            type="submit"
            disabled={loading}
            style={{
              padding: 10,
              width: "100%",
              background: "#06b6d4",
              color: "#fff",
              border: "none",
              borderRadius: 6,
            }}
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default Login;
