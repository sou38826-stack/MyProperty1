import React, { useState, useMemo } from "react";
import { useFetch } from "../hooks/useFetch";

const FiltersPanel: React.FC<{ onFilter?: (q: any) => void }> = ({
  onFilter,
}) => {
  const { data, loading, error } = useFetch("/api/districts");
  const districts = Array.isArray(data) ? data : [];
  const [selectedDistrict, setSelectedDistrict] = useState<string>("");
  const [selectedTaluka, setSelectedTaluka] = useState<string>("");

  const talukas = useMemo(() => {
    const found = districts.find((d: any) => d.district === selectedDistrict);
    return found && Array.isArray(found.talukas) ? found.talukas : [];
  }, [districts, selectedDistrict]);

  const apply = () => {
    onFilter?.({
      district: selectedDistrict || null,
      taluka: selectedTaluka || null,
    });
  };

  return (
    <aside style={{ padding: 12, border: "1px solid #eee", borderRadius: 8 }}>
      <h4>Filters</h4>
      {loading && <div>Loading districts...</div>}
      {error && <div style={{ color: "red" }}>Failed to load districts</div>}

      <div style={{ marginTop: 8 }}>
        <label>District</label>
        <select
          style={{ width: "100%", padding: 8 }}
          value={selectedDistrict}
          onChange={(e) => {
            setSelectedDistrict(e.target.value);
            setSelectedTaluka("");
          }}
        >
          <option value="">Any</option>
          {districts.map((d: any) => (
            <option key={d.district} value={d.district}>
              {d.district}
            </option>
          ))}
        </select>
      </div>

      <div style={{ marginTop: 8 }}>
        <label>Taluka</label>
        <select
          style={{ width: "100%", padding: 8 }}
          value={selectedTaluka}
          onChange={(e) => setSelectedTaluka(e.target.value)}
        >
          <option value="">Any</option>
          {talukas.map((t: string) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      <div style={{ marginTop: 8 }}>
        <button
          onClick={apply}
          style={{
            background: "#00bfa6",
            color: "#fff",
            padding: 8,
            borderRadius: 6,
          }}
        >
          Apply
        </button>
      </div>
    </aside>
  );
};

export default FiltersPanel;
