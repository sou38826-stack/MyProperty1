import React, { useEffect, useState } from "react";

interface Property {
  id?: string;
  title?: string;
  district?: string;
  taluka?: string;
  price?: number;
  status?: string;
  owner_name?: string;
  contact_number?: string;
  image_url?: string;
  images?: string[];
  area_sqft?: number;
  date_added?: string;
  description?: string;
  listing_type?: string;
}

interface User {
  id?: string;
  name?: string;
  email?: string;
  mobile?: string;
  role?: string;
}

const AdminDashboard: React.FC = () => {
  const [active, setActive] = useState<
    "dashboard" | "users" | "properties" | "about"
  >("dashboard");
  const [properties, setProperties] = useState<Property[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedProperty, setSelectedProperty] = useState<Property | null>(
    null
  );
  const [showDetails, setShowDetails] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  // dashboard counts
  const [totalUsers, setTotalUsers] = useState<number>(0);
  const [totalProperties, setTotalProperties] = useState<number>(0);
  const [approvedProperties, setApprovedProperties] = useState<number>(0);

  const [usersPage, setUsersPage] = useState(1);
  const [propertiesPage, setPropertiesPage] = useState(1);
  const pageSize = 7;

  function getFullUrl(src?: string) {
    if (!src) return "";
    if (String(src).startsWith("http")) return src;
    const api =
      (import.meta as any).env?.VITE_API_URL ||
      window.location.protocol +
        "//" +
        window.location.hostname +
        (window.location.port ? ":" + window.location.port : "");
    const a = String(api || "").trim();
    const s = String(src || "").trim();
    if (!a) return s;
    if (a.endsWith("/") && s.startsWith("/")) return a.slice(0, -1) + s;
    if (!a.endsWith("/") && !s.startsWith("/")) return a + "/" + s;
    return a + s;
  }

  async function makeHeaders() {
    const token = localStorage.getItem("token") || "";
    const headers: HeadersInit = { "Content-Type": "application/json" };
    if (token)
      (headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
    return headers;
  }

  async function loadUsers() {
    setLoading(true);
    setError(null);
    try {
      const headers = await makeHeaders();
      const res = await fetch("/api/admin/users", { headers });
      const data = await res.json().catch(() => ({}));
      setLoading(false);
      if (!res.ok)
        return setError(
          data && data.error ? data.error : "Failed to load users"
        );
      setUsers(data.users || []);
      setUsersPage(1);
    } catch (e: any) {
      setLoading(false);
      setError(e?.message || "Failed to load users");
    }
  }

  async function fetchProperties() {
    setLoading(true);
    setError(null);
    try {
      const headers = await makeHeaders();
      const res = await fetch("/api/admin/properties", { headers });
      const data = await res.json().catch(() => ({}));
      setLoading(false);
      if (!res.ok)
        return setError(
          data && data.error ? data.error : "Failed to load properties"
        );
      setProperties(data.properties || []);
      setPropertiesPage(1);
    } catch (e: any) {
      setLoading(false);
      setError(e?.message || "Failed to load properties");
    }
  }

  async function setStatus(id: string | undefined, status: string) {
    if (!id) return;
    try {
      const headers = await makeHeaders();
      const res = await fetch(`/api/admin/properties/${id}/status`, {
        method: "POST",
        headers,
        body: JSON.stringify({ status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok)
        return alert(data && data.error ? data.error : "Failed to update");
      setProperties((prev) =>
        prev.map((p) =>
          p.id === id
            ? Object.assign({}, p, {
                status: (data.property && data.property.status) || status,
              })
            : p
        )
      );
    } catch (e) {
      alert("Failed to update status");
    }
  }

  function openDetails(p: Property) {
    setSelectedProperty(p);
    setShowDetails(true);
  }
  function closeDetails() {
    setSelectedProperty(null);
    setShowDetails(false);
  }
  function openRejectModal(p: Property) {
    setSelectedProperty(p);
    setRejectReason("");
    setShowRejectModal(true);
  }
  function closeRejectModal() {
    setSelectedProperty(null);
    setRejectReason("");
    setShowRejectModal(false);
  }

  async function performReject() {
    if (!selectedProperty) return;
    const id = selectedProperty.id;
    try {
      const headers = await makeHeaders();
      const res = await fetch(`/api/admin/properties/${id}/status`, {
        method: "POST",
        headers,
        body: JSON.stringify({ status: "rejected", reason: rejectReason }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok)
        return alert(data && data.error ? data.error : "Failed to reject");
      setProperties((prev) =>
        prev.map((p) =>
          p.id === id
            ? Object.assign({}, p, {
                status: (data.property && data.property.status) || "rejected",
              })
            : p
        )
      );
      closeRejectModal();
    } catch (e) {
      alert("Failed to reject");
    }
  }

  function handleRowClick(e: React.MouseEvent, p: Property) {
    const target = e.target as HTMLElement;
    if (target.closest("button") || target.closest("a")) return;
    openDetails(p);
  }

  // load dashboard totals
  async function loadDashboardCounts() {
    setLoading(true);
    setError(null);
    try {
      const headers = await makeHeaders();

      // Try the lightweight count endpoints first
      const resUsers = await fetch("/api/admin/users/count", { headers });
      const resProps = await fetch("/api/admin/properties/count", { headers });

      // If both succeed, use them
      if (resUsers.ok && resProps.ok) {
        const uData = await resUsers.json().catch(() => ({}));
        const pData = await resProps.json().catch(() => ({}));
        setTotalUsers(uData.count || 0);
        setTotalProperties(pData.count || 0);
        setApprovedProperties(pData.approved || 0);
        setLoading(false);
        return;
      }

      // Fallback: fetch full lists and compute counts client-side
      const [uRes, pRes] = await Promise.all([
        fetch("/api/admin/users", { headers }),
        fetch("/api/admin/properties", { headers }),
      ]);
      const uJson = await uRes.json().catch(() => ({}));
      const pJson = await pRes.json().catch(() => ({}));
      const usersList = uJson.users || [];
      const propsList = pJson.properties || [];
      setTotalUsers(usersList.length);
      setTotalProperties(propsList.length);
      setApprovedProperties(
        propsList.filter((pp: any) => pp && pp.status === "approved").length
      );
      setLoading(false);
    } catch (e: any) {
      setLoading(false);
      setError(e?.message || "Failed to load counts");
    }
  }

  useEffect(() => {
    if (active === "dashboard") loadDashboardCounts();
    else if (active === "users") loadUsers();
    else if (active === "properties") fetchProperties();
  }, [active]);

  const usersPages = Math.max(1, Math.ceil(users.length / pageSize));
  const propertiesPages = Math.max(1, Math.ceil(properties.length / pageSize));

  // derived counts for pie chart
  const rejectedCount = properties.filter(
    (p) => p.status === "rejected"
  ).length;
  const pendingCount = Math.max(
    0,
    totalProperties - approvedProperties - rejectedCount
  );
  const pieParts = [
    totalUsers,
    approvedProperties,
    rejectedCount,
    pendingCount,
  ];
  const pieLabels = [
    "Users",
    "Approved Properties",
    "Rejected Properties",
    "Pending Properties",
  ];
  const pieColors = ["#6366f1", "#06b6d4", "#fb923c", "#facc15"];
  const pieSum = pieParts.reduce((a, b) => a + b, 0) || 1;
  // build conic-gradient stops
  let _acc = 0;
  const pieStops = pieParts.map((v, i) => {
    const pct = Math.round((v / pieSum) * 100);
    const start = _acc;
    _acc += pct;
    const end = i === pieParts.length - 1 ? 100 : _acc;
    return `${pieColors[i]} ${start}% ${end}%`;
  });
  const pieGradient = `conic-gradient(${pieStops.join(",")})`;

  function renderImageTag(src?: string, w = 100, h = 100, alt = "") {
    if (!src)
      return <div style={{ width: w, height: h, background: "#f8fafc" }} />;
    const full = getFullUrl(src);
    return (
      <img
        src={full}
        alt={alt}
        style={{ width: w, height: h, objectFit: "cover" }}
        onError={(e) => {
          (e.target as HTMLImageElement).src =
            'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="' +
            w +
            '" height="' +
            h +
            '"><rect width="100%" height="100%" fill="%23f8fafc"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="%239ca3af" font-size="12">No image</text></svg>';
        }}
      />
    );
  }

  return (
    <div style={{ padding: 36 }}>
      <style>{`
        .admin-wrap{display:flex;gap:28px;align-items:flex-start}
        .sidebar{width:260px;border-right:1px solid #eef6fb;padding:24px;box-sizing:border-box;background:#fbfdfe;border-radius:12px}
        .card{background:#fff;border-radius:20px;padding:40px;box-shadow:0 25px 60px rgba(0,0,0,0.08);width:100%;animation:fadeIn .28s ease}
        @keyframes fadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
        .nav-item{display:flex;align-items:center;gap:12px;padding:12px 16px;border-radius:10px;cursor:pointer;transition:all .15s ease}
        .nav-item:hover{transform:translateX(6px)}
        .nav-item.active{background:#06b6d4;color:#fff}
        .admin-table{width:100%;border-collapse:collapse;margin-top:12px}
        .admin-table thead th{color:#6b7280;padding:12px;text-align:left;font-weight:700;font-size:13px}
        .admin-table tbody tr{border-top:1px solid #f1f5f9;transition:background .12s ease}
        .admin-table tbody tr:hover{background:linear-gradient(90deg,rgba(6,182,212,0.03),rgba(6,182,212,0.02))}
        .cell{padding:12px;vertical-align:middle}
        .avatar{width:40px;height:40px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;color:#fff;font-weight:700}
        .status-chip{display:inline-block;padding:6px 10px;border-radius:999px;font-weight:700;font-size:13px}
        .btn{padding:8px 12px;border-radius:8px;border:1px solid #e6eef6;background:#fff;cursor:pointer}
      `}</style>

      <div className="admin-wrap">
        <aside className="sidebar">
          <div style={{ fontWeight: 800, marginBottom: 12 }}>Admin</div>
          <div style={{ marginBottom: 16, color: "#6b7280" }}>
            Manage users and listings
          </div>

          <div
            role="button"
            className={`nav-item ${active === "dashboard" ? "active" : ""}`}
            onClick={() => setActive("dashboard")}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path
                d="M3 13h8V3H3v10zM13 21h8V11h-8v10zM3 21h8v-6H3v6z"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span style={{ marginLeft: 8 }}>Dashboard</span>
          </div>

          <div
            role="button"
            className={`nav-item ${active === "users" ? "active" : ""}`}
            onClick={() => setActive("users")}
          >
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              style={{ color: active === "users" ? "#fff" : "#06b6d4" }}
            >
              <path
                d="M12 12c2.761 0 5-2.239 5-5s-2.239-5-5-5-5 2.239-5 5 2.239 5 5 5z"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M4 20c0-3.313 4-6 8-6s8 2.687 8 6"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>Users</span>
          </div>

          <div
            role="button"
            className={`nav-item ${active === "properties" ? "active" : ""}`}
            onClick={() => setActive("properties")}
          >
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              style={{ color: active === "properties" ? "#fff" : "#06b6d4" }}
            >
              <path
                d="M3 11L12 3l9 8"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M5 11v8a1 1 0 0 0 1 1h3v-6h6v6h3a1 1 0 0 0 1-1v-8"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>Properties</span>
          </div>

          <div
            role="button"
            className={`nav-item ${active === "about" ? "active" : ""}`}
            onClick={() => setActive("about")}
            style={{ marginTop: 12 }}
          >
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              style={{ color: active === "about" ? "#fff" : "#06b6d4" }}
            >
              <path
                d="M12 2v10"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>About</span>
          </div>
        </aside>

        <main style={{ flex: 1 }}>
          <div className="card" style={{ minHeight: 720, padding: 32 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <h2 style={{ margin: 0, fontSize: 22 }}>
                {active === "dashboard"
                  ? "Dashboard"
                  : active === "users"
                  ? "Users"
                  : active === "properties"
                  ? "Properties"
                  : "About"}
              </h2>
              <div>
                {active === "users" && (
                  <button className="btn" onClick={loadUsers}>
                    Refresh
                  </button>
                )}
                {active === "properties" && (
                  <button className="btn" onClick={fetchProperties}>
                    Refresh
                  </button>
                )}
              </div>
            </div>

            <div style={{ marginTop: 18 }}>
              {error && <div style={{ color: "red" }}>{error}</div>}
              {loading && <div>Loading...</div>}

              {active === "dashboard" && (
                <div
                  style={{
                    marginBottom: 18,
                    display: "flex",
                    flexDirection: "column",
                    gap: 16,
                  }}
                >
                  <div style={{ display: "flex", gap: 16 }}>
                    <div
                      style={{
                        flex: 1,
                        padding: 12,
                        borderRadius: 10,
                        background: "#06b6d4",
                        color: "#fff",
                      }}
                    >
                      <div style={{ fontSize: 12, opacity: 0.9 }}>
                        Total Users
                      </div>
                      <div style={{ fontSize: 20, fontWeight: 800 }}>
                        {totalUsers}
                      </div>
                    </div>
                    <div
                      style={{
                        flex: 1,
                        padding: 12,
                        borderRadius: 10,
                        background: "#ef4444",
                        color: "#fff",
                      }}
                    >
                      <div style={{ fontSize: 12, opacity: 0.9 }}>
                        Total Properties
                      </div>
                      <div style={{ fontSize: 20, fontWeight: 800 }}>
                        {totalProperties}
                      </div>
                    </div>
                    <div
                      style={{
                        flex: 1,
                        padding: 12,
                        borderRadius: 10,
                        background: "#10b981",
                        color: "#fff",
                      }}
                    >
                      <div style={{ fontSize: 12, opacity: 0.9 }}>Approved</div>
                      <div style={{ fontSize: 20, fontWeight: 800 }}>
                        {approvedProperties}
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center" }}>
                      <button className="btn" onClick={loadDashboardCounts}>
                        Refresh
                      </button>
                    </div>
                  </div>

                  {/* Pie overview card */}
                  <div
                    style={{ display: "flex", gap: 20, alignItems: "center" }}
                  >
                    <div
                      style={{
                        flex: 1,
                        borderRadius: 12,
                        padding: 18,
                        background: "#fff",
                        boxShadow: "0 8px 30px rgba(2,6,23,0.06)",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <div style={{ fontWeight: 700 }}>Card's Overview</div>
                        <div style={{ color: "#94a3b8", fontSize: 13 }}>
                          Summary
                        </div>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          gap: 12,
                          alignItems: "center",
                          marginTop: 12,
                        }}
                      >
                        <div
                          style={{
                            width: 160,
                            height: 160,
                            borderRadius: "50%",
                            background: pieGradient,
                          }}
                        />
                        <div style={{ flex: 1 }}>
                          <div
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              gap: 8,
                            }}
                          >
                            {pieParts.map((v, idx) => (
                              <div
                                key={idx}
                                style={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                }}
                              >
                                <div
                                  style={{
                                    display: "flex",
                                    gap: 8,
                                    alignItems: "center",
                                  }}
                                >
                                  <span
                                    style={{
                                      width: 12,
                                      height: 12,
                                      background: pieColors[idx],
                                      borderRadius: 4,
                                    }}
                                  />
                                  <span>{pieLabels[idx]}</span>
                                </div>
                                <div style={{ color: "#64748b" }}>
                                  {Math.round((v / pieSum) * 100)}%
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {active === "users" && (
                <>
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Mobile</th>
                        <th>Role</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users
                        .slice((usersPage - 1) * pageSize, usersPage * pageSize)
                        .map((u) => (
                          <tr key={u.id}>
                            <td className="cell">
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 12,
                                }}
                              >
                                <span
                                  className="avatar"
                                  style={{ background: "#06b6d4" }}
                                >
                                  {(u.name || "-")
                                    .split(" ")
                                    .map((s) => s[0])
                                    .slice(0, 2)
                                    .join("")
                                    .toUpperCase()}
                                </span>
                                <span>{u.name || "-"}</span>
                              </span>
                            </td>
                            <td className="cell">{u.email || "-"}</td>
                            <td className="cell">{u.mobile || "-"}</td>
                            <td className="cell">{u.role || "user"}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>

                  {users.length > pageSize && (
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "flex-end",
                        gap: 8,
                        marginTop: 12,
                      }}
                    >
                      <button
                        className="btn"
                        onClick={() => setUsersPage((p) => Math.max(1, p - 1))}
                        disabled={usersPage === 1}
                      >
                        Prev
                      </button>
                      {Array.from({ length: usersPages }, (_, i) => i + 1).map(
                        (n) => (
                          <button
                            key={n}
                            className="btn"
                            onClick={() => setUsersPage(n)}
                            style={{
                              background:
                                usersPage === n ? "#06b6d4" : undefined,
                              color: usersPage === n ? "#fff" : undefined,
                            }}
                          >
                            {n}
                          </button>
                        )
                      )}
                      <button
                        className="btn"
                        onClick={() =>
                          setUsersPage((p) => Math.min(usersPages, p + 1))
                        }
                        disabled={usersPage === usersPages}
                      >
                        Next
                      </button>
                    </div>
                  )}
                </>
              )}

              {active === "properties" && (
                <>
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Title</th>
                        <th>Owner</th>
                        <th>Contact</th>
                        <th>Price</th>
                        <th>Status</th>
                        <th>Image</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {properties
                        .slice(
                          (propertiesPage - 1) * pageSize,
                          propertiesPage * pageSize
                        )
                        .map((p) => (
                          <tr
                            key={p.id}
                            onClick={(e) => handleRowClick(e, p)}
                            style={{ cursor: "pointer" }}
                          >
                            <td
                              className="cell"
                              style={{
                                display: "flex",
                                gap: 12,
                                alignItems: "center",
                              }}
                            >
                              <div
                                style={{
                                  width: 44,
                                  height: 44,
                                  background: "#fdece7",
                                  borderRadius: 8,
                                  display: "inline-flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                }}
                              >
                                <svg
                                  width="18"
                                  height="18"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                >
                                  <path
                                    d="M3 11L12 3l9 8"
                                    stroke="#ff7a7a"
                                    strokeWidth="1.4"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                  <path
                                    d="M5 11v8a1 1 0 0 0 1 1h3v-6h6v6h3a1 1 0 0 0 1-1v-8"
                                    stroke="#ff7a7a"
                                    strokeWidth="1.4"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                              </div>
                              <span>{p.title}</span>
                            </td>
                            <td className="cell">{p.owner_name}</td>
                            <td className="cell">{p.contact_number}</td>
                            <td className="cell">
                              {p.price != null ? `₹${p.price}` : "-"}
                            </td>
                            <td className="cell">
                              <span
                                className="status-chip"
                                style={{
                                  background:
                                    p.status === "approved"
                                      ? "#DCFCE7"
                                      : p.status === "rejected"
                                      ? "#FEE2E2"
                                      : "#FEF3C7",
                                  color:
                                    p.status === "approved"
                                      ? "#15803D"
                                      : p.status === "rejected"
                                      ? "#B91C1C"
                                      : "#B45309",
                                }}
                              >
                                {(p.status || "pending").toUpperCase()}
                              </span>
                            </td>
                            <td className="cell">
                              {renderImageTag(
                                p.image_url ||
                                  (p.images && p.images[0]) ||
                                  undefined,
                                100,
                                100,
                                p.title || ""
                              )}
                            </td>
                            <td className="cell">
                              <button
                                className="btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setStatus(p.id, "approved");
                                }}
                                style={{
                                  marginRight: 8,
                                  background: "#06b6d4",
                                  color: "#fff",
                                  border: "none",
                                }}
                              >
                                Approve
                              </button>
                              <button
                                className="btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openRejectModal(p);
                                }}
                                style={{
                                  background: "#fff",
                                  border: "1px solid #f1f5f9",
                                }}
                              >
                                Reject
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>

                  {properties.length > pageSize && (
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "flex-end",
                        gap: 8,
                        marginTop: 12,
                      }}
                    >
                      <button
                        className="btn"
                        onClick={() =>
                          setPropertiesPage((p) => Math.max(1, p - 1))
                        }
                        disabled={propertiesPage === 1}
                      >
                        Prev
                      </button>
                      {Array.from(
                        { length: propertiesPages },
                        (_, i) => i + 1
                      ).map((n) => (
                        <button
                          key={n}
                          className="btn"
                          onClick={() => setPropertiesPage(n)}
                          style={{
                            background:
                              propertiesPage === n ? "#06b6d4" : undefined,
                            color: propertiesPage === n ? "#fff" : undefined,
                          }}
                        >
                          {n}
                        </button>
                      ))}
                      <button
                        className="btn"
                        onClick={() =>
                          setPropertiesPage((p) =>
                            Math.min(propertiesPages, p + 1)
                          )
                        }
                        disabled={propertiesPage === propertiesPages}
                      >
                        Next
                      </button>
                    </div>
                  )}
                </>
              )}

              {active === "about" && (
                <div style={{ color: "#475569", marginTop: 8 }}>
                  This admin panel allows approval/rejection of property
                  listings and basic user management.
                </div>
              )}
            </div>
          </div>
        </main>
      </div>

      {/* Details modal */}
      {showDetails && selectedProperty && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(2,6,23,0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1200,
          }}
          onClick={closeDetails}
        >
          <div
            style={{
              width: "90%",
              maxWidth: 960,
              background: "#fff",
              borderRadius: 10,
              padding: 20,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
              }}
            >
              <div>
                <h3 style={{ margin: 0 }}>{selectedProperty.title}</h3>
                <div style={{ color: "#64748b", marginTop: 6 }}>
                  {selectedProperty.district}{" "}
                  {selectedProperty.taluka
                    ? `• ${selectedProperty.taluka}`
                    : ""}
                </div>
              </div>
              <div>
                <button
                  onClick={closeDetails}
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

            <div style={{ display: "flex", gap: 18, marginTop: 16 }}>
              <div style={{ flex: "0 0 420px" }}>
                {selectedProperty.image_url ||
                (selectedProperty.images && selectedProperty.images[0]) ? (
                  <img
                    src={getFullUrl(
                      selectedProperty.image_url ||
                        (selectedProperty.images &&
                          selectedProperty.images[0]) ||
                        ""
                    )}
                    alt="img"
                    style={{
                      width: "100%",
                      height: 380,
                      objectFit: "cover",
                      borderRadius: 8,
                    }}
                    onError={(e) => {
                      (e.target as HTMLImageElement).src =
                        'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="380"><rect width="100%" height="100%" fill="%23f8fafc"/></svg>';
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: "100%",
                      height: 380,
                      background: "#f8fafc",
                      borderRadius: 8,
                    }}
                  />
                )}

                {selectedProperty.images &&
                  selectedProperty.images.length > 1 && (
                    <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                      {selectedProperty.images.slice(1, 5).map((s, i) => (
                        <div
                          key={i}
                          style={{
                            width: 72,
                            height: 48,
                            borderRadius: 6,
                            overflow: "hidden",
                            background: "#eef2ff",
                          }}
                        >
                          <img
                            src={getFullUrl(s)}
                            alt={`img-${i}`}
                            style={{
                              width: "100%",
                              height: "100%",
                              objectFit: "cover",
                            }}
                            onError={(e) => {
                              (e.target as HTMLImageElement).src =
                                'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="72" height="48"><rect width="100%" height="100%" fill="%23eef2ff"/></svg>';
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  )}
              </div>

              <div style={{ flex: 1 }}>
                <div style={{ color: "#0f172a", fontWeight: 700 }}>
                  {selectedProperty.price != null
                    ? `₹${selectedProperty.price.toLocaleString()}`
                    : ""}
                </div>
                <p style={{ marginTop: 12 }}>
                  {selectedProperty.description || "-"}
                </p>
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
                      {selectedProperty.owner_name || "-"}
                    </dd>
                  </div>
                  <div>
                    <dt style={{ fontSize: 12, color: "#64748b" }}>Contact</dt>
                    <dd style={{ margin: "4px 0 0" }}>
                      {selectedProperty.contact_number || "-"}
                    </dd>
                  </div>
                  <div>
                    <dt style={{ fontSize: 12, color: "#64748b" }}>Type</dt>
                    <dd style={{ margin: "4px 0 0" }}>
                      {selectedProperty.listing_type || "-"}
                    </dd>
                  </div>
                  <div>
                    <dt style={{ fontSize: 12, color: "#64748b" }}>
                      Area (sqft)
                    </dt>
                    <dd style={{ margin: "4px 0 0" }}>
                      {selectedProperty.area_sqft || "-"}
                    </dd>
                  </div>
                </dl>

                <div style={{ marginTop: 12, color: "#64748b" }}>
                  Added:{" "}
                  {selectedProperty.date_added
                    ? new Date(selectedProperty.date_added).toLocaleString()
                    : "-"}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reject modal */}
      {showRejectModal && selectedProperty && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(2,6,23,0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1300,
          }}
        >
          <div
            style={{
              width: 480,
              background: "#fff",
              borderRadius: 8,
              padding: 18,
            }}
          >
            <h3 style={{ margin: 0 }}>Reject Listing</h3>
            <div style={{ color: "#64748b", marginTop: 8 }}>
              Provide a reason for rejecting this listing.
            </div>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Reason for rejection"
              style={{
                width: "100%",
                minHeight: 120,
                marginTop: 12,
                padding: 8,
                boxSizing: "border-box",
              }}
            />
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 8,
                marginTop: 12,
              }}
            >
              <button onClick={closeRejectModal} className="btn">
                Cancel
              </button>
              <button
                onClick={performReject}
                style={{
                  padding: "8px 12px",
                  background: "#ef4444",
                  color: "#fff",
                  border: "none",
                  borderRadius: 8,
                }}
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
