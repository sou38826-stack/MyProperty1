import React, { useEffect, useState } from "react";
import {
  getPendingProperties,
  approvePropertyByAdmin,
  rejectPropertyByAdmin,
  verifyPropertyByAdmin,
  deletePropertyByAdmin,
} from "../services/api";

interface PendingProperty {
  id: string;
  title?: string;
  price?: number;
  district?: string;
  taluka?: string;
  status?: string;
  ownerId?: string;
  photos?: string[];
  verified?: boolean;
}

const AdminPanel: React.FC = () => {
  const [pending, setPending] = useState<PendingProperty[]>([]);
  const [loading, setLoading] = useState(false);

  async function loadPending() {
    setLoading(true);
    try {
      const data = await getPendingProperties();
      setPending(data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPending();
  }, []);

  async function handleApprove(id: string) {
    await approvePropertyByAdmin(id);
    await loadPending();
  }
  async function handleReject(id: string) {
    const reason =
      prompt("Rejection reason (optional):") || "Rejected by admin";
    await rejectPropertyByAdmin(id, reason);
    await loadPending();
  }
  async function handleVerify(id: string) {
    await verifyPropertyByAdmin(id);
    await loadPending();
  }
  async function handleDelete(id: string) {
    if (!confirm("Delete this property permanently?")) return;
    await deletePropertyByAdmin(id);
    await loadPending();
  }

  return (
    <div className="admin-panel">
      <h2>Admin - Pending Listings</h2>
      {loading && <div>Loading...</div>}
      {!loading && pending.length === 0 && <div>No pending listings.</div>}
      <ul>
        {pending.map((p) => (
          <li
            key={p.id}
            style={{ border: "1px solid #ddd", padding: 12, marginBottom: 8 }}
          >
            <div style={{ display: "flex", gap: 12 }}>
              <div style={{ flex: 1 }}>
                <strong>{p.title || "Untitled"}</strong>
                <div>
                  {p.district} — {p.taluka}
                </div>
                <div>Price: {p.price}</div>
                <div>Status: {p.status}</div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={() => handleApprove(p.id)}>Approve</button>
                <button onClick={() => handleReject(p.id)}>Reject</button>
                <button onClick={() => handleVerify(p.id)}>Verify</button>
                <button onClick={() => handleDelete(p.id)}>Delete</button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default AdminPanel;
