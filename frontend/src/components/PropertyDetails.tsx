import React from "react";

interface Props {
  id?: string;
  title?: string;
  images?: string[];
  description?: string;
  district?: string;
  taluka?: string;
  price?: number;
  verified?: boolean;
}

const PropertyDetails: React.FC<Props> = ({
  title,
  images,
  description,
  district,
  taluka,
  price,
  verified,
}) => {
  return (
    <div className="property-page">
      <h2>{title}</h2>
      <div className="property-hero">
        <div className="property-images">
          {images && images.length ? (
            <img
              src={`/uploads/${images[0]}`}
              alt={title}
              style={{ width: "100%", borderRadius: 8 }}
            />
          ) : (
            <div
              style={{
                width: "100%",
                height: 300,
                background: "#eee",
                borderRadius: 8,
              }}
            >
              No image
            </div>
          )}
        </div>
        <div className="property-details">
          <div>
            <strong>Location:</strong> {district} / {taluka}
          </div>
          <div>
            <strong>Price:</strong> ₹{price?.toLocaleString() || "—"}
          </div>
          {verified && (
            <div style={{ color: "#00bfa6", fontWeight: 700 }}>Verified ✅</div>
          )}
          <p style={{ marginTop: 12 }}>{description}</p>
        </div>
      </div>
    </div>
  );
};

export default PropertyDetails;
