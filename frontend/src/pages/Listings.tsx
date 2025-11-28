import React, { useEffect, useState } from "react";
import { getProperties } from "../services/api";
import PropertyDetailsModal from "../components/PropertyDetailsModal";
import "../styles/statusColors.css";

const Listings: React.FC = () => {
  const [properties, setProperties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalProp, setModalProp] = useState<any>(null);
  const [query, setQuery] = useState("");
  const [user, setUser] = useState<any>(null);
  const [editingProp, setEditingProp] = useState<any>(null);
  const [editForm, setEditForm] = useState<any>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // pagination
  const [page, setPage] = useState(1);
  const pageSize = 8;

  // reset page when query changes
  useEffect(() => setPage(1), [query]);

  useEffect(() => {
    let mounted = true;
    getProperties()
      .then((list) => {
        if (mounted) setProperties(list || []);
      })
      .catch((err) => console.error("Failed to load properties", err))
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("user");
      if (raw) {
        setUser(JSON.parse(raw));
      } else {
        // try to derive from JWT token
        const token = localStorage.getItem("token");
        if (token) {
          try {
            const parts = String(token).split(".");
            if (parts.length >= 2) {
              const payload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
              const padded =
                payload + "=".repeat((4 - (payload.length % 4)) % 4);
              const decoded = JSON.parse(atob(padded));
              const derived: any = {};
              if (decoded.id) derived.id = decoded.id;
              if (decoded.mobile) derived.mobile = decoded.mobile;
              if (decoded.phone) derived.mobile = decoded.phone;
              if (Object.keys(derived).length) setUser(derived);
            }
          } catch (e) {
            /* ignore */
          }
        }
      }
    } catch (e) {}
  }, []);

  const API_BASE =
    (import.meta && import.meta.env && import.meta.env.VITE_API_URL) ||
    `${window.location.protocol}//${window.location.hostname}:5000`;

  // reuse AddPropertyForm styles/classes for edit modal
  const inputClass =
    "w-full p-3 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-teal-200";
  const labelClass = "block text-sm font-medium mb-1";
  const scopedStyles = `
    .listings-edit .primary { background: linear-gradient(180deg,#06b6d4,#0596a6); color: #fff; padding: 8px 12px; border: none; border-radius: 6px; }
    .listings-edit .secondary { padding: 8px 12px; border: 1px solid #d1d5db; border-radius: 6px; background:#fff }
    .listings-edit input, .listings-edit select, .listings-edit textarea { padding:8px; border:1px solid #ccc; border-radius:6px; box-sizing:border-box }
  `;

  function openEdit(prop: any, ev?: any) {
    if (ev) ev.stopPropagation();
    setEditingProp(prop);
    setEditForm({
      title: prop.title || "",
      owner_name: prop.owner_name || "",
      district: prop.district || "",
      taluka: prop.taluka || prop.taluk || "",
      city: prop.city || "",
      contact_number: prop.contact_number || "",
      price: prop.price != null ? String(prop.price) : "",
      area_sqft: prop.area_sqft != null ? String(prop.area_sqft) : "",
      description: prop.description || "",
    });
  }

  async function handleEditSave() {
    if (!editingProp || !editForm) return;
    const payload = Object.assign({}, editForm);
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(
        `${API_BASE}/api/properties/${editingProp.id || editingProp._id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok)
        return alert(data && data.error ? data.error : "Update failed");
      const updated = data.property || Object.assign({}, editingProp, payload);
      setProperties((prev) =>
        prev.map((p) =>
          String(p.id || p._id) === String(editingProp.id || editingProp._id)
            ? updated
            : p
        )
      );
      setEditingProp(null);
      setEditForm(null);
    } catch (e) {
      alert("Update failed");
    }
  }

  async function handleDeleteProp(prop: any, ev?: any) {
    if (ev) ev.stopPropagation();
    if (!window.confirm("Delete this property?")) return;
    const id = String(prop.id || prop._id);
    // mark as deleting to trigger animation and overlay
    setDeletingId(id);
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`${API_BASE}/api/properties/${id}`, {
        method: "DELETE",
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setDeletingId(null);
        return alert(data && data.error ? data.error : "Delete failed");
      }
      // wait for animation to play before removing from list
      setTimeout(() => {
        setProperties((prev) =>
          prev.filter((p) => String(p.id || p._id) !== id)
        );
        if (modalProp && String(modalProp.id || modalProp._id) === id)
          setModalProp(null);
        setDeletingId(null);
      }, 600); // should match CSS animation duration
    } catch (e) {
      setDeletingId(null);
      alert("Delete failed");
    }
  }

  return (
    <div style={{ padding: 20 }}>
      <h1>All Properties</h1>
      <div
        style={{
          display: "flex",
          gap: 8,
          alignItems: "center",
          marginBottom: 12,
        }}
      >
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by title, city or district"
          style={{
            padding: 8,
            borderRadius: 6,
            border: "1px solid #ccc",
            minWidth: 300,
            height: 36,
            boxSizing: "border-box",
          }}
        />
        <button
          type="button"
          onClick={() => setQuery("")}
          className="secondary yellow"
          style={{
            background: "linear-gradient(180deg,#fbbf24,#f59e0b)",
            color: "#1f2937",
            borderColor: "#f59e0b",
            padding: "8px 12px",
            borderRadius: 8,
            cursor: "pointer",
          }}
        >
          Clear
        </button>
      </div>
      {loading ? (
        <div>Loading properties...</div>
      ) : properties.length === 0 ? (
        <div>No properties found.</div>
      ) : (
        <div
          style={{ maxHeight: 600, overflowY: "auto", overflowX: "auto" }}
          className="table-card"
        >
          <table className="table-clean">
            <thead>
              <tr>
                <th>Title</th>
                <th>Taluk</th>
                <th>District</th>
                <th>Contact</th>
                <th>Price</th>
                <th>Area</th>
                <th>Image</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {(() => {
                const filtered = properties.filter((p) => {
                  const q = String(query || "")
                    .trim()
                    .toLowerCase();
                  if (!q) return true;
                  const vals = [p.title, p.city, p.district].map((v) =>
                    String(v || "").toLowerCase()
                  );
                  return vals.some((v) => v && v.indexOf(q) !== -1);
                });

                const totalPages = Math.max(
                  1,
                  Math.ceil(filtered.length / pageSize)
                );
                const current = Math.min(page, totalPages);
                const start = (current - 1) * pageSize;
                const pageItems = filtered.slice(start, start + pageSize);

                return (
                  <>
                    {pageItems.map((p, idx) => {
                      const title = p.title || p.owner_name || "-";
                      const taluk = p.taluk || p.taluka || "-";
                      const district = p.district || "-";
                      const contact =
                        p.contact || p.owner_mobile || p.owner_name || "-";
                      const price =
                        p.price != null ? p.price : p.price_text || "-";
                      const areaVal = p.area || p.area_sqft || "-";
                      const status =
                        p.status ||
                        (p.verified_by_admin ? "approved" : "pending");
                      const img =
                        p.image ||
                        (Array.isArray(p.images) && p.images.length
                          ? p.images[0]
                          : null);
                      const imgSrc = img
                        ? String(img).startsWith("http")
                          ? img
                          : `${API_BASE}${img}`
                        : "";
                      const isOwner = (() => {
                        try {
                          if (!user) return false;
                          if (
                            p.owner_id &&
                            user.id &&
                            String(p.owner_id) === String(user.id)
                          )
                            return true;
                          if (
                            p.contact_number &&
                            user.mobile &&
                            String(p.contact_number) === String(user.mobile)
                          )
                            return true;
                        } catch (e) {}
                        return false;
                      })();

                      return (
                        <tr
                          key={p.id || p._id || idx}
                          style={{ borderBottom: "1px solid #f3f4f6" }}
                          className={`table-row-anim ${
                            String(p.id || p._id) === deletingId
                              ? "deleting-row"
                              : ""
                          }`}
                          onClick={() => setModalProp(p)}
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
                              if (s === "rejected")
                                return (
                                  <span className="status-badge status-rejected">
                                    {status}
                                  </span>
                                );
                              return (
                                <span className="status-badge">{status}</span>
                              );
                            })()}
                          </td>
                          <td style={{ padding: 8, minWidth: 140 }}>
                            <div style={{ display: "flex", gap: 8 }}>
                              <button
                                title={isOwner ? "Edit" : "Edit (owner only)"}
                                type="button"
                                onClick={(ev) => {
                                  ev.stopPropagation();
                                  if (!isOwner) return;
                                  openEdit(p, ev);
                                }}
                                disabled={!isOwner}
                                style={{
                                  padding: "6px 8px",
                                  borderRadius: 6,
                                  border: "1px solid #cbd5e1",
                                  background: isOwner ? "#fff" : "#f8fafc",
                                  opacity: isOwner ? 1 : 0.5,
                                  cursor: isOwner ? "pointer" : "not-allowed",
                                }}
                              >
                                ✏️
                              </button>
                              <button
                                title={
                                  isOwner ? "Delete" : "Delete (owner only)"
                                }
                                type="button"
                                onClick={(ev) => {
                                  ev.stopPropagation();
                                  if (!isOwner) return;
                                  handleDeleteProp(p, ev);
                                }}
                                disabled={!isOwner}
                                style={{
                                  padding: "6px 8px",
                                  borderRadius: 6,
                                  border: "1px solid #f55004ff",
                                  background: isOwner
                                    ? "linear-gradient(180deg,#ef4444,#dc2626)"
                                    : "#fff6f6",
                                  color: isOwner ? "#fff" : "#ef4444",
                                  opacity: isOwner ? 1 : 0.5,
                                  cursor: isOwner ? "pointer" : "not-allowed",
                                }}
                              >
                                <svg
                                  width="16"
                                  height="16"
                                  viewBox="0 0 24 24"
                                  xmlns="http://www.w3.org/2000/svg"
                                  style={{ display: "block" }}
                                  aria-hidden="true"
                                >
                                  <path
                                    fill={isOwner ? "#fff" : "#ef4444"}
                                    d="M6 7h12v13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V7zm3-4h6l1 1h4v2H2V4h4l1-1z"
                                  />
                                </svg>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}

                    <tr>
                      <td colSpan={9} style={{ padding: 12 }}>
                        <style>{`
                          .primary { background: linear-gradient(180deg,#06b6d4,#0596a6); color: #fff; padding: 8px 12px; border: none; border-radius: 8px; cursor: pointer; font-weight: 600; }
                          .primary:hover { filter:brightness(0.98); transform: translateY(-1px); }
                          .secondary { padding: 8px 12px; border: 1px solid #d1d5db; border-radius: 8px; background: #fff; cursor: pointer; font-weight: 600; }
                          .secondary.yellow { background: linear-gradient(180deg,#fbbf24,#f59e0b); color:#1f2937; border-color:#f59e0b; }
                        `}</style>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "center",
                            gap: 8,
                            alignItems: "center",
                          }}
                        >
                          <button
                            className="secondary"
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                            disabled={page <= 1}
                          >
                            Prev
                          </button>
                          {Array.from(
                            { length: totalPages },
                            (_, i) => i + 1
                          ).map((n) => (
                            <button
                              key={n}
                              className="secondary"
                              onClick={() => setPage(n)}
                              style={{
                                background: page === n ? "#06b6d4" : undefined,
                                color: page === n ? "#fff" : undefined,
                              }}
                            >
                              {n}
                            </button>
                          ))}
                          <button
                            className="secondary"
                            onClick={() =>
                              setPage((p) => Math.min(totalPages, p + 1))
                            }
                            disabled={page >= totalPages}
                          >
                            Next
                          </button>
                        </div>
                      </td>
                    </tr>
                  </>
                );
              })()}
            </tbody>
          </table>
          {/* Deleting overlay animation */}
          {deletingId && (
            <div
              style={{
                position: "fixed",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                pointerEvents: "none",
                zIndex: 3000,
              }}
            >
              <div
                style={{
                  width: 160,
                  height: 160,
                  borderRadius: 9999,
                  background:
                    "radial-gradient(circle at 30% 30%, #ff6b6b, #ef4444)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: "0 12px 40px rgba(0,0,0,0.4)",
                  animation: "pop 600ms ease",
                }}
              >
                <svg
                  width="80"
                  height="80"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden
                >
                  <path
                    d="M6 7h12v13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V7z"
                    fill="#fff"
                  />
                  <path d="M9 3h6l1 1h4v2H2V4h4l1-1z" fill="#fff" />
                </svg>
              </div>
              <style>{`@keyframes pop { 0% { transform: scale(0.6); opacity: 0 } 60% { transform: scale(1.06); opacity: 1 } 100% { transform: scale(1); opacity: 1 } }
                .deleting-row { transform-origin: left center; animation: slideAway 600ms ease forwards }
                @keyframes slideAway { 0% { opacity: 1; transform: translateX(0) scaleY(1) } 100% { opacity: 0; transform: translateX(30px) scaleY(0.92) }}
              `}</style>
            </div>
          )}
          {/* Edit modal styled like AddPropertyForm */}
          {editingProp && editForm && (
            <div
              className="listings-edit"
              style={{
                position: "fixed",
                inset: 0,
                background: "rgba(0,0,0,0.4)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 2000,
              }}
              onClick={() => {
                setEditingProp(null);
                setEditForm(null);
              }}
            >
              <style>{scopedStyles}</style>
              <div
                style={{
                  background: "#fff",
                  padding: 20,
                  borderRadius: 8,
                  minWidth: 520,
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <h3 style={{ marginTop: 0 }}>Edit property</h3>
                <form
                  className=""
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleEditSave();
                  }}
                >
                  <div style={{ display: "grid", gap: 10 }}>
                    <label className={labelClass}>Title</label>
                    <input
                      className={inputClass}
                      value={editForm.title}
                      onChange={(e) =>
                        setEditForm({ ...editForm, title: e.target.value })
                      }
                    />

                    <label className={labelClass}>Owner name</label>
                    <input
                      className={inputClass}
                      value={editForm.owner_name}
                      onChange={(e) =>
                        setEditForm({ ...editForm, owner_name: e.target.value })
                      }
                    />

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr",
                        gap: 10,
                      }}
                    >
                      <div>
                        <label className={labelClass}>District</label>
                        <input
                          className={inputClass}
                          value={editForm.district}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              district: e.target.value,
                            })
                          }
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Taluka</label>
                        <input
                          className={inputClass}
                          value={editForm.taluka}
                          onChange={(e) =>
                            setEditForm({ ...editForm, taluka: e.target.value })
                          }
                        />
                      </div>
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr",
                        gap: 10,
                      }}
                    >
                      <div>
                        <label className={labelClass}>City</label>
                        <input
                          className={inputClass}
                          value={editForm.city}
                          onChange={(e) =>
                            setEditForm({ ...editForm, city: e.target.value })
                          }
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Contact number</label>
                        <input
                          className={inputClass}
                          value={editForm.contact_number}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              contact_number: e.target.value,
                            })
                          }
                        />
                      </div>
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr",
                        gap: 10,
                      }}
                    >
                      <div>
                        <label className={labelClass}>Price</label>
                        <input
                          className={inputClass}
                          value={editForm.price}
                          onChange={(e) =>
                            setEditForm({ ...editForm, price: e.target.value })
                          }
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Area (sqft)</label>
                        <input
                          className={inputClass}
                          value={editForm.area_sqft}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              area_sqft: e.target.value,
                            })
                          }
                        />
                      </div>
                    </div>

                    <label className={labelClass}>Description</label>
                    <textarea
                      className={inputClass}
                      rows={4}
                      value={editForm.description}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          description: e.target.value,
                        })
                      }
                    />

                    <div
                      style={{
                        display: "flex",
                        gap: 8,
                        justifyContent: "flex-end",
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProp(null);
                          setEditForm(null);
                        }}
                        className="secondary"
                      >
                        Cancel
                      </button>
                      <button type="submit" className="primary">
                        Update
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}
      {modalProp && (
        <PropertyDetailsModal
          property={modalProp}
          onClose={() => setModalProp(null)}
        />
      )}
    </div>
  );
};

export default Listings;
