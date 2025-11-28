import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getPropertyById } from "../services/api";

const VerifiedBadge: React.FC = () => (
  <span style={{ color: "green", marginLeft: 8 }}>Verified by Admin ✅</span>
);

const PropertyPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const id = searchParams.get("id") || "";
  const [property, setProperty] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return setLoading(false);
    (async () => {
      try {
        const data = await getPropertyById(id);
        setProperty(data);
      } catch (err) {
        setProperty(null);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  if (loading) return <div>Loading...</div>;
  if (!property) return <div>Property not found</div>;

  return (
    <div style={{ maxWidth: 900, margin: "0 auto" }}>
      <h1>
        {property.title || "Untitled property"}
        {property.verified && <VerifiedBadge />}
      </h1>
      <div>
        {property.photos && property.photos.length > 0 ? (
          <div style={{ display: "flex", gap: 8 }}>
            {property.photos.map((p: string, idx: number) => (
              <img
                key={idx}
                src={p}
                alt=""
                style={{ width: 240, height: 160, objectFit: "cover" }}
              />
            ))}
          </div>
        ) : (
          <div>No images</div>
        )}
      </div>

      <h3>Details</h3>
      <div>Price: {property.price}</div>
      <div>Type: {property.type}</div>
      <div>
        Location: {property.district} — {property.taluka}
      </div>
      <p>{property.description}</p>

      <h3>Contact Seller</h3>
      <div>Name: {property.ownerName || "Seller"}</div>
      <div>
        Email:{" "}
        <a href={`mailto:${property.ownerEmail}`}>{property.ownerEmail}</a>
      </div>
      {property.ownerPhone && (
        <div>
          Phone:{" "}
          <a href={`tel:${property.ownerPhone}`}>{property.ownerPhone}</a>
        </div>
      )}
    </div>
  );
};

export default PropertyPage;
