import React, { useState } from "react";

const SearchBar: React.FC<{
  onSearch?: (q: any) => void;
  districts?: any[];
}> = ({ onSearch }) => {
  const [q, setQ] = useState("");

  function onSearchHandler() {
    try {
      const ev = new CustomEvent("myproperty:search", { detail: { query: q } });
      window.dispatchEvent(ev);
    } catch (e) {}
  }

  return (
    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search location or keyword"
        style={{ padding: 8, flex: 1 }}
      />
      <select style={{ padding: 8 }}>
        <option>Buy</option>
        <option>Sell</option>
        <option>Rent</option>
        <option>Commercial</option>
      </select>
      <button
        onClick={onSearchHandler}
        style={{
          background: "#00bfa6",
          color: "#fff",
          padding: "8px 12px",
          borderRadius: 6,
        }}
      >
        Search
      </button>
    </div>
  );
};

export default SearchBar;
