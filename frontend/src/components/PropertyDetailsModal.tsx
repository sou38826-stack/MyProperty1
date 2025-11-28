import React from "react";

export default function PropertyDetailsModal({
  property,
  onClose,
}: {
  property: any;
  onClose: () => void;
}) {
  if (!property) return null;
  const rawStatus =
    property.status || (property.verified_by_admin ? "approved" : "pending");
  const statusKey = String(rawStatus || "").toLowerCase();
  const statusLabel = statusKey.charAt(0).toUpperCase() + statusKey.slice(1);
  const imgList =
    property.images && property.images.length
      ? property.images
      : property.image
      ? [property.image]
      : [];

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(2,6,23,0.6)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 60,
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: "90%",
          maxWidth: 900,
          background: "#fff",
          borderRadius: 12,
          padding: 20,
          boxShadow: "0 20px 60px rgba(2,6,23,0.4)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 12,
          }}
        >
          <div>
            <h2 style={{ margin: 0 }}>
              {property.title || property.owner_name || "Property details"}
            </h2>
            <div style={{ color: "#475569", marginTop: 6 }}>
              {property.district || ""}{" "}
              {property.taluka || property.taluk
                ? `• ${property.taluka || property.taluk}`
                : ""}
            </div>
          </div>
          <div>
            <button
              onClick={onClose}
              style={{
                border: "none",
                background: "transparent",
                fontSize: 18,
                cursor: "pointer",
              }}
            >
              ✕
            </button>
          </div>
        </div>

        <div style={{ display: "flex", gap: 18, marginTop: 18 }}>
          <div style={{ flex: "0 0 320px" }}>
            {imgList.length ? (
              <div
                style={{
                  borderRadius: 8,
                  overflow: "hidden",
                  height: 220,
                  background: "#eef2ff",
                }}
              >
                <img
                  src={
                    String(imgList[0]).startsWith("http")
                      ? imgList[0]
                      : `${
                          (import.meta &&
                            import.meta.env &&
                            import.meta.env.VITE_API_URL) ||
                          window.location.protocol +
                            "//" +
                            window.location.hostname +
                            ":5000"
                        }${imgList[0]}`
                  }
                  alt="prop"
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              </div>
            ) : (
              <div
                style={{ borderRadius: 8, height: 220, background: "#f8fafc" }}
              />
            )}

            {imgList.length > 1 && (
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                {imgList.slice(1, 5).map((src: any, i: number) => (
                  <div
                    key={i}
                    style={{
                      width: 64,
                      height: 44,
                      borderRadius: 6,
                      overflow: "hidden",
                      background: "#eef2ff",
                    }}
                  >
                    <img
                      src={
                        String(src).startsWith("http")
                          ? src
                          : `${
                              (import.meta &&
                                import.meta.env &&
                                import.meta.env.VITE_API_URL) ||
                              window.location.protocol +
                                "//" +
                                window.location.hostname +
                                ":5000"
                            }${src}`
                      }
                      alt={`img-${i}`}
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                      }}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ flex: 1 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div style={{ color: "#0f172a", fontWeight: 700 }}>
                {property.price != null
                  ? `₹${property.price.toLocaleString()}`
                  : ""}
              </div>
              <div>
                <span
                  style={{
                    padding: "6px 10px",
                    borderRadius: 999,
                    fontWeight: 700,
                    background:
                      statusKey === "approved"
                        ? "rgba(16,185,129,0.12)"
                        : statusKey === "pending"
                        ? "rgba(239,68,68,0.08)"
                        : "rgba(148,163,184,0.08)",
                    color:
                      statusKey === "approved"
                        ? "#059669"
                        : statusKey === "pending"
                        ? "#dc2626"
                        : "#475569",
                  }}
                >
                  {statusLabel}
                </span>
              </div>
            </div>

            <div style={{ marginTop: 12, color: "#111827" }}>
              <p style={{ marginTop: 0 }}>{property.description || "-"}</p>
              <dl
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 8,
                }}
              >
                <div>
                  <dt style={{ fontSize: 12, color: "#64748b" }}>Owner</dt>
                  <dd style={{ margin: "4px 0 0" }}>
                    {property.owner_name || property.owner || "-"}
                  </dd>
                </div>
                <div>
                  <dt style={{ fontSize: 12, color: "#64748b" }}>Contact</dt>
                  <dd style={{ margin: "4px 0 0" }}>
                    {property.contact || property.owner_mobile || "-"}
                  </dd>
                </div>
                <div>
                  <dt style={{ fontSize: 12, color: "#64748b" }}>Type</dt>
                  <dd style={{ margin: "4px 0 0" }}>{property.type || "-"}</dd>
                </div>
                <div>
                  <dt style={{ fontSize: 12, color: "#64748b" }}>
                    Area (sqft)
                  </dt>
                  <dd style={{ margin: "4px 0 0" }}>
                    {property.area || property.area_sqft || "-"}
                  </dd>
                </div>
              </dl>

              <div style={{ marginTop: 12, color: "#64748b" }}>
                Added:{" "}
                {property.date_added
                  ? new Date(property.date_added).toLocaleString()
                  : "-"}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
