import React, { useEffect, useState } from "react";
import { getProperties } from "../services/api";
// import FiltersPanel from "../components/FiltersPanel";
// SearchBar removed from hero; keep search control near the properties table
import PropertyDetailsModal from "../components/PropertyDetailsModal";
import "../styles/statusColors.css";

const Home: React.FC = () => {
  const [properties, setProperties] = useState<any[]>([]);
  const [loadingProps, setLoadingProps] = useState(true);
  const [districtFilter, setDistrictFilter] = useState("");
  const [talukFilter, setTalukFilter] = useState("");
  const [districtsList, setDistrictsList] = useState<
    { district: string; talukas: string[] }[]
  >([]);
  const [modalProp, setModalProp] = useState<any>(null);

  const scopedStyles = `
    .home-buttons { display: flex; gap: 12px; align-items: center; margin-top: 8px; }
    .home-buttons .primary { background: linear-gradient(180deg,#06b6d4,#0596a6); color: #fff; padding: 8px 14px; border: none; border-radius: 8px; cursor: pointer; font-weight: 600; }
    .home-buttons .primary:hover { filter:brightness(0.98); transform: translateY(-1px); }
    .home-buttons .secondary { padding: 8px 12px; border: 1px solid #d1d5db; border-radius: 8px; background: #fff; cursor: pointer; font-weight: 600; }
    .home-buttons .secondary.yellow { background: linear-gradient(180deg,#fbbf24,#f59e0b); color:#1f2937; border-color:#f59e0b; }
    /* global button classes so other buttons (table area) inherit styles */
    .primary { background: linear-gradient(180deg,#06b6d4,#0596a6); color: #fff; padding: 8px 12px; border: none; border-radius: 8px; cursor: pointer; font-weight: 600; }
    .primary:hover { filter:brightness(0.98); transform: translateY(-1px); }
    .secondary { padding: 8px 12px; border: 1px solid #d1d5db; border-radius: 8px; background: #fff; cursor: pointer; font-weight: 600; }
    .secondary.yellow { background: linear-gradient(180deg,#fbbf24,#f59e0b); color:#1f2937; border-color:#f59e0b; }
    .secondary.yellow:hover { filter:brightness(0.98); transform: translateY(-1px); }
    /* stabilize table search input */
    .table-search-input { padding: 8px; border-radius: 6px; border: 1px solid #ccc; min-width: 240px; height: 36px; box-sizing: border-box; }
  `;

  const API_BASE =
    (import.meta &&
      (import.meta as any).env &&
      (import.meta as any).env.VITE_API_URL) ||
    `${window.location.protocol}//${window.location.hostname}:5000`;

  useEffect(() => {
    let mounted = true;
    getProperties()
      .then((list) => {
        if (mounted) setProperties(Array.isArray(list) ? list : []);
      })
      .catch((err) => console.error("Failed to load properties", err))
      .finally(() => {
        if (mounted) setLoadingProps(false);
      });
    // fetch canonical districts/talukas for filters
    fetch(`${API_BASE}/api/districts`, { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (!mounted) return;
        const arr = Array.isArray(data.districts)
          ? data.districts
          : Array.isArray(data)
          ? data
          : [];
        if (!arr || !arr.length) return;
        if (typeof arr[0] === "object" && (arr[0].district || arr[0].name)) {
          const list = (arr as any[])
            .map((d) => ({
              district: String(d.district || d.name || "").trim(),
              talukas: Array.isArray(d.talukas) ? d.talukas.map(String) : [],
            }))
            .filter((x) => x.district);
          setDistrictsList(list);
        } else {
          const list = (arr as any[]).map(String).filter(Boolean);
          setDistrictsList(list.map((d) => ({ district: d, talukas: [] })));
        }
      })
      .catch((err) => {
        console.warn("Failed to load districts list", err);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const featured = properties
    .filter((p: any) => p.verified_by_admin)
    .slice(0, 6);

  const [query, setQuery] = useState("");

  // pagination
  const [page, setPage] = useState(1);
  const pageSize = 8;

  // reset page when filters/search change
  useEffect(() => {
    setPage(1);
  }, [query, districtFilter, talukFilter]);

  // Listen for search events from the SearchBar component (emitted via window)
  useEffect(() => {
    function onGlobalSearch(e: any) {
      try {
        const q = e && e.detail && String(e.detail.query || "").trim();
        setQuery(q);
      } catch (err) {}
    }
    window.addEventListener(
      "myproperty:search",
      onGlobalSearch as EventListener
    );
    return () =>
      window.removeEventListener(
        "myproperty:search",
        onGlobalSearch as EventListener
      );
  }, []);

  return (
    <div>
      <section className="hero">
        <div className="app-container">
          <div className="hero-content">
            <h1 className="title">Welcome to MyProperty</h1>
            <p className="subtitle">Your dream property awaits!</p>

            <div className="search-row">
              {/* top search removed — use the search box above the properties table instead */}
            </div>
          </div>
        </div>
      </section>

      <div className="app-container">
        <h2 className="section-title">Quick Filters</h2>
        <div className="home-grid">
          <aside className="filters-card">
            <div style={{ padding: 8 }}>
              <style>{scopedStyles}</style>
              <h3 style={{ marginBottom: 8 }}>Filters</h3>

              <div style={{ marginBottom: 8 }}>
                <label style={{ display: "block", marginBottom: 6 }}>
                  District
                </label>
                <select
                  value={districtFilter}
                  onChange={(e) => {
                    setDistrictFilter(e.target.value);
                    setTalukFilter("");
                  }}
                  style={{ width: "100%", padding: 8 }}
                >
                  <option value="">Any</option>
                  {districtsList.map((d) => (
                    <option key={d.district} value={d.district}>
                      {d.district}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: 8 }}>
                <label style={{ display: "block", marginBottom: 6 }}>
                  Taluka
                </label>
                <select
                  value={talukFilter}
                  onChange={(e) => setTalukFilter(e.target.value)}
                  style={{ width: "100%", padding: 8 }}
                >
                  <option value="">Any</option>
                  {(districtFilter
                    ? districtsList.find((x) => x.district === districtFilter)
                        ?.talukas || []
                    : Array.from(
                        new Set(districtsList.flatMap((x) => x.talukas))
                      ).filter(Boolean)
                  ).map((t: string) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="home-buttons">
                <button
                  type="button"
                  onClick={() => {
                    /* no-op: filters applied automatically */
                  }}
                  className="primary"
                >
                  Apply
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDistrictFilter("");
                    setTalukFilter("");
                  }}
                  className="secondary yellow"
                >
                  Clear
                </button>
              </div>
            </div>
          </aside>

          <div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <h2 className="text-xl font-semibold mb-4">All Properties</h2>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <input
                  className="table-search-input"
                  placeholder="Search by taluk, district, title or city"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                {/* <button
                  type="button"
                  className="secondary yellow"
                  onClick={() => setQuery("")}
                >
                  Clear
                  
                </button> */}
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="secondary yellow"
                >
                  Clear
                </button>
              </div>
            </div>

            {loadingProps ? (
              <div>Loading properties...</div>
            ) : properties.length === 0 ? (
              <div>No properties yet.</div>
            ) : (
              <div
                style={{ maxHeight: 400, overflowY: "auto" }}
                className="overflow-x-auto table-card"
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
                    </tr>
                  </thead>
                  <tbody>
                    {
                      // compute filtered list and current page items
                      (() => {
                        const filtered = properties.filter((p) => {
                          const q = String(query || "")
                            .trim()
                            .toLowerCase();
                          if (q) {
                            const vals = [
                              p.district || "",
                              p.taluk || p.taluka || "",
                              p.title || "",
                              p.city || "",
                              p.owner_name || "",
                            ].map((x) => String(x).toLowerCase());
                            const found = vals.some(
                              (v) => v && v.indexOf(q) !== -1
                            );
                            if (!found) return false;
                          }
                          if (districtFilter && p.district !== districtFilter)
                            return false;
                          const pTaluk = p.taluk || p.taluka || "";
                          if (talukFilter && pTaluk !== talukFilter)
                            return false;
                          return true;
                        });

                        const totalPages = Math.max(
                          1,
                          Math.ceil(filtered.length / pageSize)
                        );
                        const current = Math.min(page, totalPages);
                        const start = (current - 1) * pageSize;
                        const pageItems = filtered.slice(
                          start,
                          start + pageSize
                        );

                        return (
                          <>
                            {pageItems.map((p: any, idx: number) => {
                              const taluk = p.taluk || p.taluka || "-";
                              const district = p.district || "-";
                              const contact =
                                p.contact ||
                                p.owner_mobile ||
                                p.owner_name ||
                                "-";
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
                              return (
                                <tr
                                  key={p.id || p._id || idx}
                                  className="table-row-anim"
                                  onClick={() => setModalProp(p)}
                                  style={{ cursor: "pointer" }}
                                >
                                  <td>{p.title || p.owner_name || "-"}</td>
                                  <td>{taluk}</td>
                                  <td>{district}</td>
                                  <td>{contact}</td>
                                  <td>{price}</td>
                                  <td>{areaVal}</td>
                                  <td>
                                    {imgSrc ? (
                                      <div className="prop-image">
                                        <img src={imgSrc} alt="prop" />
                                      </div>
                                    ) : (
                                      <div className="prop-image" />
                                    )}
                                  </td>
                                  <td>
                                    {(() => {
                                      const s = String(
                                        status || ""
                                      ).toLowerCase();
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
                                        <span className="status-badge">
                                          {status}
                                        </span>
                                      );
                                    })()}
                                  </td>
                                </tr>
                              );
                            })}

                            {/* pagination controls */}
                            <tr>
                              <td colSpan={8} style={{ padding: 12 }}>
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
                                    onClick={() =>
                                      setPage((p) => Math.max(1, p - 1))
                                    }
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
                                        background:
                                          page === n ? "#06b6d4" : undefined,
                                        color: page === n ? "#fff" : undefined,
                                      }}
                                    >
                                      {n}
                                    </button>
                                  ))}
                                  <button
                                    className="secondary"
                                    onClick={() =>
                                      setPage((p) =>
                                        Math.min(totalPages, p + 1)
                                      )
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
                      })()
                    }
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
      {modalProp && (
        <PropertyDetailsModal
          property={modalProp}
          onClose={() => setModalProp(null)}
        />
      )}
    </div>
  );
};

export default Home;
