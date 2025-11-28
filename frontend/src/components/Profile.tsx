import React from "react";
import { useNavigate } from "react-router-dom";

const Profile: React.FC = () => {
  const navigate = useNavigate();
  const raw = localStorage.getItem("user");
  const user = raw ? JSON.parse(raw) : null;

  if (!user) {
    // if no user, redirect to login
    navigate("/login");
    return null;
  }

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    // notify other components (header) about auth change
    window.dispatchEvent(new Event("authChange"));
    navigate("/");
  };

  return (
    <div style={{ padding: 20, maxWidth: 720, margin: "40px auto" }}>
      <h2 style={{ marginBottom: 8 }}>Profile</h2>
      <div
        style={{
          background: "#fff",
          color: "#111",
          padding: 18,
          borderRadius: 8,
        }}
      >
        <p>
          <strong>Name:</strong> {user.name}
        </p>
        <p>
          <strong>Phone:</strong> {user.mobile}
        </p>
        {user.gender && (
          <p>
            <strong>Gender:</strong> {user.gender}
          </p>
        )}
        <div style={{ marginTop: 12 }}>
          <button
            onClick={handleLogout}
            style={{ padding: "8px 12px", borderRadius: 6, cursor: "pointer" }}
          >
            Logout
          </button>
        </div>
      </div>
    </div>
  );
};

export default Profile;
