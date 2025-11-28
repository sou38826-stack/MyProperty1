import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import bgImage from "../images/pexels-alexander-f-ungerer-157458816-31473345.jpg";

interface LoginFormProps {
  onLogin?: (data: any) => void;
}

const LoginForm: React.FC<LoginFormProps> = ({ onLogin }) => {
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
        body: JSON.stringify({ name: String(name).trim(), mobile }),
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

      if (onLogin) {
        try {
          onLogin(data);
        } catch (e) {
          /* ignore */
        }
      }

      window.dispatchEvent(new Event("authChange"));
      navigate("/dashboard");
    } catch (err: any) {
      setLoading(false);
      setError(err?.message || "Login failed");
    }
  };

  const styles: { [k: string]: React.CSSProperties } = {
    container: {
      position: "fixed",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      height: "100vh",
      width: "100%",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      backgroundImage: `url(${bgImage})`,
      backgroundSize: "cover",
      backgroundPosition: "center",
      backgroundRepeat: "no-repeat",
      backgroundAttachment: "fixed",
      zIndex: 0,
      padding: 0,
      margin: 0,
      color: "#fff",
    },
    overlay: {
      position: "absolute",
      inset: 0,
      background: "rgba(8,10,22,0.55)",
      zIndex: 1,
    },
    cardWrap: {
      position: "relative",
      zIndex: 2,
      width: "100%",
      maxWidth: 520,
      padding: "2rem",
      boxSizing: "border-box",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    },
    card: {
      width: "100%",
      background: "rgba(0,0,0,0.45)",
      borderRadius: 12,
      padding: "2rem",
      boxShadow: "0 10px 30px rgba(0,0,0,0.6)",
      border: "1px solid rgba(255,255,255,0.06)",
      backdropFilter: "blur(6px)",
      WebkitBackdropFilter: "blur(6px)",
      color: "#fff",
    },
    header: {
      textAlign: "center",
      marginBottom: "1rem",
      fontSize: "1.25rem",
      fontWeight: 700,
      color: "#fff",
    },
    field: {
      marginBottom: "0.9rem",
      display: "flex",
      flexDirection: "column",
    },
    label: {
      marginBottom: 6,
      fontSize: "0.9rem",
      color: "rgba(255,255,255,0.78)",
    },
    input: {
      padding: "0.9rem 1.25rem",
      fontSize: "1.05rem",
      borderRadius: 6,
      border: "1px solid rgba(255,255,255,0.12)",
      background: "rgba(255,255,255,0.03)",
      color: "#fff",
      outline: "none",
      boxShadow: "inset 0 1px 0 rgba(255,255,255,0.02)",
      height: 52,
      width: "100%",
      boxSizing: "border-box",
    },
    error: { color: "#fda4af", marginBottom: "0.75rem", textAlign: "center" },
    btn: {
      width: "100%",
      padding: "12px 18px",
      background: "linear-gradient(90deg,#ffb6a0,#ff7a7a)",
      color: "#081024",
      border: "none",
      borderRadius: 9999,
      cursor: "pointer",
      fontWeight: 700,
      fontSize: "1rem",
      boxShadow: "0 6px 18px rgba(0,0,0,0.25)",
      transition: "transform .08s ease, box-shadow .08s ease",
    },
    footer: {
      marginTop: "1rem",
      textAlign: "center",
      fontSize: "0.95rem",
      color: "#e6eef6",
    },
    link: { color: "#cfe9ff", textDecoration: "underline" },
  };

  return (
    <div style={styles.container}>
      <div style={styles.overlay} aria-hidden="true" />
      <div style={styles.cardWrap}>
        <div style={styles.card} role="main" aria-label="Login card">
          <style>{`.lf-input::placeholder { color: rgba(255,255,255,0.5); } .lf-input { box-shadow: inset 0 1px 0 rgba(255,255,255,0.02); }`}</style>
          <h2 style={styles.header}>Login</h2>
          {error && <div style={styles.error}>{error}</div>}
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: 16 }}>
              <input
                className="lf-input"
                id="login-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
                aria-label="Full name"
                style={styles.input}
              />
            </div>

            <div style={{ marginBottom: 16 }}>
              <input
                className="lf-input"
                id="login-mobile"
                value={mobile}
                onChange={(e) => handleMobileChange(e.target.value)}
                placeholder="10 digit mobile number"
                aria-label="Mobile number"
                style={styles.input}
              />
            </div>

            <div style={{ marginTop: "1.25rem" }}>
              <button type="submit" style={styles.btn} disabled={loading}>
                {loading ? "Logging in..." : "Login"}
              </button>
            </div>
          </form>

          <div style={styles.footer}>
            Don't have an account?{" "}
            <a href="/signup" style={styles.link}>
              Sign up
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginForm;
