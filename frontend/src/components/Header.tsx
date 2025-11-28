import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

const Header: React.FC = () => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<any>(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  });
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onAuth = () => {
      try {
        setUser(JSON.parse(localStorage.getItem("user") || "null"));
      } catch {
        setUser(null);
      }
    };
    const onDoc = (e: MouseEvent) => {
      if (!ref.current) return;
      if (e.target instanceof Node && !ref.current.contains(e.target))
        setOpen(false);
    };
    window.addEventListener("authChange", onAuth as EventListener);
    document.addEventListener("click", onDoc);
    return () => {
      window.removeEventListener("authChange", onAuth as EventListener);
      document.removeEventListener("click", onDoc);
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.dispatchEvent(new Event("authChange"));
    setOpen(false);
    navigate("/");
  };

  return (
    <motion.header
      initial={{ y: -8, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.2 }}
      style={{
        background: "var(--color-teal)",
        boxShadow: "0 1px 6px rgba(2,6,23,0.06)",
      }}
    >
      <div
        className="app-container"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0.45rem 0",
        }}
      >
        {/* <img
            src="/logo.png"
            alt="MyProperty"
            style={{
              width: 28,
              height: 28,
              objectFit: "contain",
            }}
          /> */}
        <span
          style={{
            color: "white",
            fontWeight: 700,
            fontSize: "1rem",
          }}
        >
          MyProperty
        </span>

        {/* inline nav (compact) */}
        <nav
          aria-label="Main navigation"
          style={{
            display: "flex",
            gap: 14,
            alignItems: "center",
            position: "relative",
          }}
        >
          <Link
            to="/"
            style={{
              color: "white",
              textDecoration: "none",
              fontSize: "0.92rem",
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              style={{ flex: "0 0 16px" }}
            >
              <path
                d="M3 11.5L12 4l9 7.5"
                stroke="white"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M5 12.5v6a1 1 0 001 1h3v-4h6v4h3a1 1 0 001-1v-6"
                stroke="white"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Home
          </Link>
          <Link
            to="/listings"
            style={{
              color: "white",
              textDecoration: "none",
              fontSize: "0.92rem",
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            Listings
          </Link>

          {/* show Post property button only when a user is logged in */}
          {(() => {
            try {
              const u = JSON.parse(localStorage.getItem("user") || "null");
              if (u) {
                return (
                  <Link
                    to="/post-property"
                    style={{
                      background: "#fff",
                      color: "#0b1220",
                      padding: "6px 10px",
                      borderRadius: 6,
                      textDecoration: "none",
                      fontWeight: 700,
                      boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
                    }}
                  >
                    Post property
                  </Link>
                );
              }
            } catch (e) {
              /* ignore */
            }
            return null;
          })()}

          <div ref={ref} style={{ position: "relative" }}>
            <button
              onClick={() => setOpen(!open)}
              style={{
                background: "transparent",
                border: "none",
                color: "#fff",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <span
                style={{
                  display: "flex",
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  background: "#fff",
                  color: "#0b1220",
                  alignItems: "center",
                  justifyContent: "center",
                  textAlign: "center",
                  fontWeight: 700,
                }}
              >
                {user
                  ? user.name
                    ? user.name.charAt(0).toUpperCase()
                    : "U"
                  : "👤"}
              </span>
            </button>

            {open && (
              <div
                style={{
                  position: "absolute",
                  right: 0,
                  top: 44,
                  width: 220,
                  background: "#fff",
                  color: "#0b1220",
                  borderRadius: 6,
                  boxShadow: "0 6px 20px rgba(0,0,0,0.15)",
                  overflow: "hidden",
                  zIndex: 50,
                }}
              >
                <div
                  style={{
                    padding: 10,
                    borderBottom: "1px solid rgba(0,0,0,0.06)",
                    background: "#f7f9fb",
                    fontWeight: 700,
                    color: "#0b1220",
                    border: "1px solid rgba(0,0,0,0.06)",
                  }}
                >
                  {user ? user.name : "LOGIN / REGISTER"}
                </div>

                <div style={{ padding: 8 }}>
                  {user ? (
                    <>
                      <Link
                        to="/profile"
                        onClick={() => setOpen(false)}
                        style={{
                          display: "block",
                          padding: "8px 10px",
                          color: "#0b1220",
                          textDecoration: "none",
                        }}
                      >
                        Profile
                      </Link>
                      <button
                        onClick={handleLogout}
                        style={{
                          display: "block",
                          width: "90%",
                          padding: "8px 10px",
                          marginTop: 6,
                          background: "#fff",
                          border: "1px solid rgba(0,0,0,0.06)",
                          cursor: "pointer",
                        }}
                      >
                        Logout
                      </button>
                    </>
                  ) : (
                    <>
                      <div
                        style={{
                          padding: "8px 10px",
                          color: "#6b7280",
                          fontSize: 13,
                        }}
                      >
                        My Activity
                      </div>
                      <Link
                        to="#"
                        style={{
                          display: "block",
                          padding: "6px 10px",
                          color: "#374151",
                          textDecoration: "none",
                        }}
                      >
                        Recently Searched
                      </Link>
                      <Link
                        to="#"
                        style={{
                          display: "block",
                          padding: "6px 10px",
                          color: "#374151",
                          textDecoration: "none",
                        }}
                      >
                        Recently Viewed
                      </Link>
                      <Link
                        to="#"
                        style={{
                          display: "block",
                          padding: "6px 10px",
                          color: "#374151",
                          textDecoration: "none",
                        }}
                      >
                        Shortlisted
                      </Link>
                      <Link
                        to="#"
                        style={{
                          display: "block",
                          padding: "6px 10px",
                          color: "#374151",
                          textDecoration: "none",
                        }}
                      >
                        Contacted
                      </Link>
                      <div
                        style={{
                          borderTop: "1px solid rgba(0,0,0,0.06)",
                          paddingTop: 8,
                          marginTop: 8,
                        }}
                      >
                        <Link
                          to="/login"
                          onClick={() => setOpen(false)}
                          style={{
                            display: "inline-block",
                            width: "90%",
                            textAlign: "center",
                            padding: "8px 10px",
                            background: "#0ea5a4",
                            color: "#fff",
                            borderRadius: 6,
                            textDecoration: "none",
                          }}
                        >
                          Login / Register
                        </Link>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </nav>
      </div>
    </motion.header>
  );
};

export default Header;
