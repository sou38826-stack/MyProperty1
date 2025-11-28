import React from "react";

const PropertyTable: React.FC<{
  items: any[];
  onEdit?: (id: string) => void;
  onDelete?: (id: string) => void;
}> = ({ items, onEdit, onDelete }) => {
  return (
    <table style={{ width: "100%", borderCollapse: "collapse" }}>
      <thead>
        <tr>
          <th style={{ textAlign: "left", padding: 8 }}>Title</th>
          <th style={{ padding: 8 }}>Status</th>
          <th style={{ padding: 8 }}>Actions</th>
        </tr>
      </thead>
      <tbody>
        {items.map((it, i) => (
          <tr
            key={it.id || it._id || `prop-${i}`}
            style={{ borderTop: "1px solid #eee" }}
          >
            <td style={{ padding: 8 }}>{it.owner_name}</td>
            <td style={{ padding: 8 }}>{it.status}</td>
            <td style={{ padding: 8 }}>
              <button onClick={() => onEdit?.(it.id)}>Edit</button>
              <button
                onClick={() => onDelete?.(it.id)}
                style={{ marginLeft: 8 }}
              >
                Delete
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};

export default PropertyTable;
