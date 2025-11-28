import React, { useEffect, useState } from "react";
import { getProperties } from "../services/api";
import PropertyDetailsModal from "./PropertyDetailsModal";

export default function FeaturedCarousel() {
  const [propsList, setPropsList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalProp, setModalProp] = useState<any>(null);

  useEffect(() => {
    let mounted = true;
    getProperties()
      .then((list) => {
        if (mounted) setPropsList(list || []);
      })
      .catch((err) => {
        console.error("Failed to load properties", err);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const API_BASE =
    (import.meta && import.meta.env && import.meta.env.VITE_API_URL) ||
    "http://localhost:3000";

  if (loading) return <div>Loading featured properties...</div>;
  if (!propsList || propsList.length === 0)
    return <div>No featured properties available.</div>;

  return (
    <div className="px-4 table-card">
      <table className="table-clean" style={{ width: "100%" }}>
        <thead>
          <tr>
            <th style={{ padding: 8 }}>Title</th>
            <th style={{ padding: 8 }}>Taluk</th>
            <th style={{ padding: 8 }}>District</th>
            <th style={{ padding: 8 }}>Contact</th>
            <th style={{ padding: 8 }}>Price</th>
            <th style={{ padding: 8 }}>Area</th>
            <th style={{ padding: 8 }}>Image</th>
            <th style={{ padding: 8 }}>Status</th>
          </tr>
        </thead>
        <tbody>
          {propsList.map((p, idx) => {
            const title = p.title || p.owner_name || "-";
            const taluk = p.taluk || p.taluka || "-";
            const district = p.district || "-";
            const contact = p.contact || p.owner_mobile || p.owner_name || "-";
            const price = p.price != null ? p.price : p.price_text || "-";
            const areaVal = p.area || p.area_sqft || "-";
            const status =
              p.status || (p.verified_by_admin ? "approved" : "pending");
            const img =
              p.image ||
              (Array.isArray(p.images) && p.images.length ? p.images[0] : null);
            const imgSrc = img
              ? String(img).startsWith("http")
                ? img
                : `${API_BASE}${img}`
              : "";
            return (
              <tr
                key={p.id || p._id || JSON.stringify(p).slice(0, 10)}
                style={{
                  borderBottom: "1px solid #f3f4f6",
                  cursor: "pointer",
                }}
                onClick={() => setModalProp(p)}
                className="table-row-anim"
              >
                <td style={{ padding: 8 }}>{title}</td>
                <td style={{ padding: 8 }}>{taluk}</td>
                <td style={{ padding: 8 }}>{district}</td>
                <td style={{ padding: 8 }}>{contact}</td>
                <td style={{ padding: 8 }}>{price}</td>
                <td style={{ padding: 8 }}>{areaVal}</td>
                <td style={{ padding: 8 }}>
                  {imgSrc ? (
                    <div className="prop-image">
                      <img src={imgSrc} alt="prop" />
                    </div>
                  ) : (
                    <div className="prop-image" />
                  )}
                </td>
                <td style={{ padding: 8 }}>
                  {(() => {
                    const s = String(status || "").toLowerCase();
                    if (s === "approved")
                      return (
                        <span className="status-badge status-approved">
                          {status}
                        </span>
                      );
                    if (s === "pending")
                      return (
                        <span className="status-badge status-pending">
                          {status}
                        </span>
                      );
                    return <span className="status-badge">{status}</span>;
                  })()}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {modalProp && (
        <PropertyDetailsModal
          property={modalProp}
          onClose={() => setModalProp(null)}
        />
      )}
    </div>
  );
}
