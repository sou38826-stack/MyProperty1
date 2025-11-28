import React, { useEffect, useState } from "react";

const PropertiesList: React.FC<{ showAll?: boolean }> = ({
  showAll = true,
}) => {
  const [propsList, setPropsList] = useState<any[]>([]);

  useEffect(() => {
    let cancelled = false;
    const fetchFromApi = async () => {
      try {
        const res = await fetch("http://localhost:5000/api/properties");
        const data = await res.json().catch(() => ({}));
        if (res.ok && !cancelled) {
          setPropsList(data.properties || []);
          return;
        }
      } catch (err) {
        // ignore
      }
      // fallback to localStorage
      const raw = localStorage.getItem("properties");
      const arr = raw ? JSON.parse(raw) : [];
      if (!cancelled) setPropsList(arr);
    };
    fetchFromApi();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!propsList.length)
    return <div style={{ padding: 20 }}>No properties yet.</div>;

  return (
    <div style={{ padding: 20 }}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th
              style={{
                textAlign: "left",
                padding: 8,
                borderBottom: "1px solid #eee",
              }}
            >
              Title
            </th>
            <th
              style={{
                textAlign: "left",
                padding: 8,
                borderBottom: "1px solid #eee",
              }}
            >
              District
            </th>
            <th
              style={{
                textAlign: "left",
                padding: 8,
                borderBottom: "1px solid #eee",
              }}
            >
              City
            </th>
            <th
              style={{
                textAlign: "left",
                padding: 8,
                borderBottom: "1px solid #eee",
              }}
            >
              Owner
            </th>
            <th
              style={{
                textAlign: "left",
                padding: 8,
                borderBottom: "1px solid #eee",
              }}
            >
              Price
            </th>
            <th
              style={{
                textAlign: "left",
                padding: 8,
                borderBottom: "1px solid #eee",
              }}
            >
              Area (sqft)
            </th>
            <th
              style={{
                textAlign: "left",
                padding: 8,
                borderBottom: "1px solid #eee",
              }}
            >
              Contact
            </th>
          </tr>
        </thead>
        <tbody>
          {propsList.map((p, i) => (
            <tr key={p.id || p._id || `prop-${i}`}>
              <td style={{ padding: 8, borderBottom: "1px solid #f3f3f3" }}>
                {p.title}
              </td>
              <td style={{ padding: 8, borderBottom: "1px solid #f3f3f3" }}>
                {p.district}
              </td>
              <td style={{ padding: 8, borderBottom: "1px solid #f3f3f3" }}>
                {p.city}
              </td>
              <td style={{ padding: 8, borderBottom: "1px solid #f3f3f3" }}>
                {p.owner}
              </td>
              <td style={{ padding: 8, borderBottom: "1px solid #f3f3f3" }}>
                {p.price}
              </td>
              <td style={{ padding: 8, borderBottom: "1px solid #f3f3f3" }}>
                {p.area}
              </td>
              <td style={{ padding: 8, borderBottom: "1px solid #f3f3f3" }}>
                {p.contact}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PropertiesList;
