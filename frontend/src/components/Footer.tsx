import React from "react";

const Footer: React.FC = () => (
  <footer
    style={{
      background: "#00111f",
      color: "#fff",
      padding: "1.5rem 0",
      marginTop: "2rem",
    }}
  >
    <div
      style={{
        maxWidth: 1100,
        margin: "0 auto",
        display: "flex",
        justifyContent: "space-between",
      }}
    >
      <div>
        <h4>Contact</h4>
        <div>Email: info@myproperty.example</div>
        <div>Phone: +91 90000 00000</div>
      </div>
      <div style={{ textAlign: "right" }}>
        <h4>Karnataka Properties</h4>
        <div>Verified listings across Karnataka</div>
      </div>
    </div>
  </footer>
);

export default Footer;
