import React, { useEffect, useState } from "react";
// removed services/api helpers — call backend /api/users endpoints directly
import { useNavigate } from "react-router-dom";
import bgImage from "../images/pexels-alexander-f-ungerer-157458816-31473345.jpg";

const SignupForm: React.FC = () => {
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [mobileError, setMobileError] = useState<string | null>(null);
  const [gender, setGender] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mobileTouched, setMobileTouched] = useState(false);
  const [mobileValid, setMobileValid] = useState(false);

  // OTP flow
  const [otpSent, setOtpSent] = useState(false);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [resendAvailableAt, setResendAvailableAt] = useState<number | null>(
    null
  );
  const [resendSeconds, setResendSeconds] = useState<number>(0);

  const navigate = useNavigate();

  function validMobile(v: string) {
    // Indian mobile numbers generally start with 6-9 and are 10 digits
    return /^[6-9]\d{9}$/.test(v);
  }

  function handleMobileChange(v: string) {
    // keep digits only, cap to 10
    let digits = String(v || "")
      .replace(/\D/g, "")
      .slice(0, 10);
    // strip leading digits until the number starts with 6-9
    while (digits && !/^[6-9]/.test(digits)) {
      digits = digits.slice(1);
    }
    setMobile(digits);
    setMobileTouched(true);
    const valid = /^[6-9]\d{9}$/.test(digits);
    setMobileValid(valid);
    setMobileError(
      valid
        ? null
        : digits
        ? "Mobile must be 10 digits and start with 6,7,8 or 9"
        : null
    );
  }

  function canResend() {
    return !resendAvailableAt || Date.now() >= resendAvailableAt;
  }

  useEffect(() => {
    // update remaining seconds every second so the UI can show a live countdown
    if (!resendAvailableAt) {
      setResendSeconds(0);
      return;
    }
    const id = setInterval(() => {
      const secs = Math.ceil(((resendAvailableAt || 0) - Date.now()) / 1000);
      if (secs <= 0) {
        setResendAvailableAt(null);
        setResendSeconds(0);
        clearInterval(id);
        return;
      }
      setResendSeconds(secs);
    }, 1000);
    // set initial value immediately
    setResendSeconds(Math.ceil(((resendAvailableAt || 0) - Date.now()) / 1000));
    return () => clearInterval(id);
  }, [resendAvailableAt]);

  async function handleSendOtp(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setError(null);
    setOtpError(null);
    if (!validMobile(mobile))
      return setError(
        "Enter a valid 10-digit mobile number starting with 6, 7, 8, or 9"
      );
    if (!name || name.trim().length < 2)
      return setError("Please enter your name");
    if (!gender) return setError("Please select your gender");

    try {
      setLoading(true);
      const res = await fetch("/api/users/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile, name }),
      });
      const data = await res.json().catch(() => ({}));
      setLoading(false);
      if (!res.ok) return setError(data?.error || "Failed to send OTP");
      setOtpSent(true);
      setResendAvailableAt(Date.now() + 60000);
      if (data?.otp) console.info("Dev OTP:", data.otp);
    } catch (err: any) {
      setLoading(false);
      setError(err?.error || err?.message || "Failed to send OTP");
    }
  }

  // New: request backend to send real SMS to the mobile number
  async function sendOtpViaSms(e?: React.MouseEvent) {
    if (e) e.preventDefault();
    setError(null);
    setOtpError(null);
    if (!validMobile(mobile))
      return setError(
        "Enter a valid 10-digit mobile number starting with 6, 7, 8, or 9"
      );
    if (!name || name.trim().length < 2)
      return setError("Please enter your name");
    if (!gender) return setError("Please select your gender");

    try {
      setLoading(true);
      const res = await fetch("/api/send-sms-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile, name }),
      });
      const data = await res.json().catch(() => ({}));
      setLoading(false);
      if (!res.ok) return setError(data?.error || "Failed to send SMS OTP");
      setOtpSent(true);
      setResendAvailableAt(Date.now() + 60000);
      if (data?.otp) console.info("Dev OTP:", data.otp);
    } catch (err: any) {
      setLoading(false);
      setError(err?.message || "Failed to send SMS OTP");
    }
  }

  async function handleVerifyOtp() {
    setOtpError(null);
    if (!/^\d{6}$/.test(otp)) return setOtpError("Enter the 6-digit OTP");
    try {
      setLoading(true);
      const res = await fetch("/api/users/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile, otp, name, gender }),
      });
      const data = await res.json().catch(() => ({}));
      setLoading(false);
      if (!res.ok) return setOtpError(data?.error || "OTP verify failed");
      // store returned token and user
      if (data && data.token) {
        try {
          localStorage.setItem("token", data.token);
        } catch (e) {}
      }
      if (data && data.user) {
        try {
          localStorage.setItem("user", JSON.stringify(data.user));
        } catch (e) {}
      }
      window.dispatchEvent(new Event("authChange"));
      navigate("/");
    } catch (err: any) {
      setLoading(false);
      setOtpError(err?.error || err?.message || "OTP verification failed");
    }
  }

  async function handleResend() {
    if (!canResend()) return;
    await handleSendOtp();
  }

  function handleFormSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setOtpError(null);
    if (otpSent) {
      // when OTP is already sent, Enter should verify
      handleVerifyOtp();
    } else {
      // otherwise Enter should send OTP
      handleSendOtp();
    }
  }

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
    title: {
      textAlign: "center",
      marginBottom: 8,
      fontSize: "1.25rem",
      fontWeight: 700,
      color: "#fff",
      opacity: 0.95,
    },
    field: {
      marginBottom: "0.85rem",
      display: "flex",
      flexDirection: "column",
    },
    input: {
      padding: "0.75rem 1rem",
      fontSize: "1rem",
      borderRadius: 6,
      border: "1px solid rgba(255,255,255,0.12)",
      background: "rgba(255,255,255,0.03)",
      color: "#fff",
      outline: "none",
      boxShadow: "inset 0 1px 0 rgba(255,255,255,0.02)",
    },
    btn: {
      width: "100%",
      padding: "0.85rem",
      background: "linear-gradient(90deg,#ffb6a0,#ff7a7a)",
      color: "#081024",
      border: "none",
      borderRadius: 6,
      cursor: "pointer",
      fontWeight: 700,
      fontSize: "1rem",
      marginTop: "0.5rem",
    },
    smallBtn: {
      padding: "0.6rem 0.9rem",
      background: "rgba(255,255,255,0.06)",
      color: "#fff",
      border: "1px solid rgba(255,255,255,0.08)",
      borderRadius: 6,
      cursor: "pointer",
      fontWeight: 600,
      fontSize: "0.9rem",
    },
    smallMuted: {
      color: "rgba(255,255,255,0.75)",
      fontSize: "0.85rem",
    },
    error: { color: "#b91c1c", marginBottom: "0.75rem", textAlign: "center" },
  };

  return (
    <div style={styles.container}>
      <div style={styles.overlay} aria-hidden="true" />
      <div style={styles.cardWrap}>
        <div style={styles.card} role="main" aria-label="Signup card">
          <div style={styles.title}>Create Account</div>

          {error && (
            <div
              style={{
                color: "#ffb4b4",
                textAlign: "center",
                marginBottom: 8,
              }}
            >
              {error}
            </div>
          )}

          <form
            noValidate
            onSubmit={handleFormSubmit}
            style={{ width: "100%" }}
          >
            <div style={styles.field}>
              <input
                id="signup-name"
                type="text"
                placeholder="Full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={styles.input}
                required
              />
            </div>

            <div style={styles.field}>
              <div style={{ marginBottom: 6 }}>
                <span style={styles.smallMuted}>Gender</span>
              </div>
              <div style={{ display: "flex", gap: 12 }}>
                <label
                  style={{ display: "flex", alignItems: "center", gap: 6 }}
                >
                  <input
                    type="radio"
                    name="gender"
                    value="male"
                    checked={gender === "male"}
                    onChange={() => setGender("male")}
                  />
                  <span style={styles.smallMuted}>Male</span>
                </label>
                <label
                  style={{ display: "flex", alignItems: "center", gap: 6 }}
                >
                  <input
                    type="radio"
                    name="gender"
                    value="female"
                    checked={gender === "female"}
                    onChange={() => setGender("female")}
                  />
                  <span style={styles.smallMuted}>Female</span>
                </label>
                <label
                  style={{ display: "flex", alignItems: "center", gap: 6 }}
                >
                  <input
                    type="radio"
                    name="gender"
                    value="other"
                    checked={gender === "other"}
                    onChange={() => setGender("other")}
                  />
                  <span style={styles.smallMuted}>Other</span>
                </label>
              </div>
            </div>

            <div style={styles.field}>
              <input
                id="signup-mobile"
                type="tel"
                placeholder="10 digit mobile number"
                value={mobile}
                onChange={(e) => handleMobileChange(e.target.value)}
                onBlur={() => setMobileTouched(true)}
                aria-invalid={mobileTouched && !mobileValid}
                style={{
                  ...styles.input,
                  ...(mobileTouched
                    ? mobileValid
                      ? styles.inputOk
                      : styles.inputError
                    : {}),
                }}
                required
              />
              {mobileTouched && (
                <div style={{ ...styles.smallMuted }}>
                  {mobileValid ? (
                    <span style={{ color: "#065f46" }}>Mobile looks good</span>
                  ) : (
                    <span style={{ color: "#b91c1c" }}>
                      {mobileError ||
                        "Enter a valid 10-digit mobile number starting with 6, 7, 8, or 9"}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
              <button
                type="submit"
                style={styles.btn}
                disabled={
                  loading ||
                  (otpSent
                    ? !/^\d{6}$/.test(otp)
                    : (mobileTouched && !mobileValid) ||
                      !name.trim() ||
                      !gender)
                }
              >
                {loading
                  ? otpSent
                    ? "Verifying..."
                    : "Processing..."
                  : otpSent
                  ? "Verify & Continue"
                  : "Send OTP"}
              </button>

              {/* <button
                type="button"
                style={{
                  ...styles.btn,
                  background: "linear-gradient(90deg,#ffb6a0,#ff7a7a)",
                  color: "#081024",
                }}
                onClick={sendOtpViaSms}
                disabled={
                  loading ||
                  (mobileTouched && !mobileValid) ||
                  !name.trim() ||
                  !gender
                }
              >
                {loading ? "Processing..." : "Send SMS OTP"}
              </button> */}
            </div>

            {otpSent && (
              <div style={{ marginTop: 12 }}>
                <p style={{ textAlign: "center", marginBottom: 8 }}>
                  We sent an OTP to {mobile}
                </p>
                <div style={styles.field}>
                  <input
                    id="signup-otp"
                    type="text"
                    value={otp}
                    onChange={(e) =>
                      setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    style={styles.input}
                    placeholder="6 digit code"
                  />
                  {otpError && (
                    <div style={{ color: "#b91c1c", marginTop: 6 }}>
                      {otpError}
                    </div>
                  )}
                </div>

                <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                  <button
                    type="button"
                    onClick={handleVerifyOtp}
                    style={styles.btn}
                    disabled={loading}
                  >
                    {loading ? "Verifying..." : "Verify & Continue"}
                  </button>
                  <button
                    type="button"
                    onClick={handleResend}
                    style={styles.smallBtn}
                    disabled={!canResend()}
                  >
                    {canResend() ? "Resend OTP" : `Resend in ${resendSeconds}s`}
                  </button>
                </div>
              </div>
            )}
          </form>

          <div style={styles.footer}>
            Already have an account?{" "}
            <a href="/login" style={styles.link}>
              Login
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignupForm;
