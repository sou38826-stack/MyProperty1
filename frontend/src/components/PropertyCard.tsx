import React from "react";
import { Link } from "react-router-dom";

interface Props {
  id: string;
  title?: string;
  district?: string;
  price?: number;
  images?: string[];
  verified?: boolean;
}

const PropertyCard: React.FC<Props> = ({
  id,
  title,
  district,
  price,
  images,
  verified,
}) => {
  const thumb =
    images && images.length
      ? `/uploads/${images[0]}`
      : "https://via.placeholder.com/300x200?text=Property";
  return (
    <div
      style={{
        border: "1px solid #e6e6e6",
        borderRadius: 8,
        overflow: "hidden",
        width: 300,
      }}
    >
      <Link
        to={`/property/${id}`}
        style={{ textDecoration: "none", color: "inherit" }}
      >
        <img
          src={thumb}
          alt={title || "property"}
          style={{ width: "100%", height: 200, objectFit: "cover" }}
        />
        <div style={{ padding: 12 }}>
          <div style={{ fontWeight: 700 }}>{title || "Untitled"}</div>
          <div style={{ color: "#666" }}>{district}</div>
          <div style={{ marginTop: 8, fontWeight: 600 }}>
            ₹{price?.toLocaleString() || "—"}
          </div>
          {verified && (
            <div style={{ marginTop: 6, color: "#00bfa6", fontWeight: 700 }}>
              Verified ✅
            </div>
          )}
        </div>
      </Link>
    </div>
  );
};

export default PropertyCard;
