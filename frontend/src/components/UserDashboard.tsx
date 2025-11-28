import React from "react";
import PropertyTable from "./PropertyTable";

const UserDashboard: React.FC<{ items?: any[] }> = ({ items = [] }) => {
  return (
    <div>
      <h2>Welcome back</h2>
      <div style={{ display: "flex", gap: 12 }}>
        <div style={{ flex: 1 }}>
          <h3>Your Stats</h3>
          <div>Properties: {items.length}</div>
        </div>
        <div style={{ flex: 3 }}>
          <PropertyTable items={items} />
        </div>
      </div>
    </div>
  );
};

export default UserDashboard;
