import React, { useState } from "react";

const ImageUploader: React.FC<{ onUploaded?: (files: string[]) => void }> = ({
  onUploaded,
}) => {
  const [files, setFiles] = useState<File[]>([]);
  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    setFiles(Array.from(e.target.files));
  };
  const upload = async () => {
    // placeholder: in real use call /api/uploads via fetch/FormData
    const names = files.map((f) => f.name);
    onUploaded?.(names);
  };
  return (
    <div>
      <input type="file" multiple onChange={onChange} />
      <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
        {files.map((f, i) => (
          <div key={i} style={{ border: "1px solid #ddd", padding: 8 }}>
            {f.name}
          </div>
        ))}
      </div>
      <button onClick={upload} style={{ marginTop: 8 }}>
        Upload (placeholder)
      </button>
    </div>
  );
};

export default ImageUploader;
