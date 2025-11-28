import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const UserNav: React.FC = () => {
  const [user, setUser] = useState<any>(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const onAuth = () => {
      try {
        setUser(JSON.parse(localStorage.getItem("user") || "null"));
      } catch {
        setUser(null);
      }
    };
    window.addEventListener("authChange", onAuth);
    return () => window.removeEventListener("authChange", onAuth);
  }, []);

  if (user) {
    return (
      <Link to="/profile" style={{ color: "#fff", textDecoration: "none" }}>
        {user.name}
      </Link>
    );
  }

  return (
    <Link to="/login" style={{ color: "#fff", textDecoration: "none" }}>
      Login
    </Link>
  );
};

export default UserNav;
