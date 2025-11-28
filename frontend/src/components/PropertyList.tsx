import React from "react";
import PropertyCard from "./PropertyCard";

interface PropItem {
  id: string;
  owner_name?: string;
  district?: string;
  price?: number;
  images?: string[];
  verified_by_admin?: boolean;
}

const PropertyList: React.FC<{ items: PropItem[] }> = ({ items }) => {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
        gap: 16,
      }}
    >
      {items.map((it) => (
        <PropertyCard
          key={it.id}
          id={it.id}
          title={it.owner_name}
          district={it.district}
          price={it.price}
          images={it.images}
          verified={it.verified_by_admin}
        />
      ))}
    </div>
  );
};

export default PropertyList;
