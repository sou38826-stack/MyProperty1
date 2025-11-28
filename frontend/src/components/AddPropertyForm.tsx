import React, { useEffect, useState, ChangeEvent, FormEvent } from "react";

const AddPropertyForm: React.FC = () => {
  const API_BASE =
    (typeof import.meta !== "undefined" &&
      (import.meta as any).env &&
      (import.meta as any).env.VITE_API_BASE) ||
    "http://localhost:5000";

  const [title, setTitle] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [districts, setDistricts] = useState<string[]>([]); // flat strings fallback
  const [districtsList, setDistrictsList] = useState<
    {
      district: string;
      talukas: string[];
    }[]
  >([]);
  const [talukas, setTalukas] = useState<string[]>([]);
  const [selectedDistrict, setSelectedDistrict] = useState("");
  const [selectedTaluka, setSelectedTaluka] = useState("");
  const [city, setCity] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [contactError, setContactError] = useState<string | null>(null);
  const [price, setPrice] = useState("");
  const [areaSqft, setAreaSqft] = useState("");
  const [listingType, setListingType] = useState<
    "" | "Buy" | "Sell" | "Rent" | "Commercial"
  >("");
  const [description, setDescription] = useState("");
  const [images, setImages] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [districtsLoading, setDistrictsLoading] = useState(false);
  const [talukasLoading, setTalukasLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [messageType, setMessageType] = useState<"error" | "success" | "info">(
    "info"
  );
  const [token, setToken] = useState<string | null>(
    localStorage.getItem("token") ||
      localStorage.getItem("jwt") ||
      localStorage.getItem("authToken") ||
      null
  );
  const [manualToken, setManualToken] = useState("");
  const [otpMobile, setOtpMobile] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [verifyingOtp, setVerifyingOtp] = useState(false);

  function isJwtLike(s: string | null | undefined) {
    if (!s || typeof s !== "string") return false;
    return s.split(".").length === 3;
  }

  // Fetch districts list from API - expect either { districts: [...] } or [...]
  useEffect(() => {
    setDistrictsLoading(true);
    fetch(`${API_BASE}/api/districts`)
      .then((res) => res.json())
      .then((data) => {
        const arr = Array.isArray(data.districts)
          ? data.districts
          : Array.isArray(data)
          ? data
          : [];
        if (!arr || !arr.length) return;
        // structured objects with talukas?
        if (typeof arr[0] === "object" && (arr[0].district || arr[0].name)) {
          const list = (arr as any[])
            .map((d) => ({
              district: String(d.district || d.name || d.District || "").trim(),
              talukas: Array.isArray(d.talukas)
                ? d.talukas.map(String)
                : Array.isArray(d.Talukas)
                ? d.Talukas.map(String)
                : [],
            }))
            .filter((x) => x.district);
          setDistrictsList(list);
          setDistricts(list.map((x) => x.district));
        } else {
          // simple array of strings
          const list = (arr as any[]).map(String).filter(Boolean);
          setDistricts(Array.from(new Set(list)).sort() as string[]);
          setDistrictsList([]);
        }
      })
      .catch((err) => console.error("Failed to fetch districts", err))
      .finally(() => setDistrictsLoading(false));
  }, [API_BASE]);

  // Derive talukas from districtsList (like Home) or fallback to API call
  useEffect(() => {
    if (!selectedDistrict) {
      setTalukas([]);
      setSelectedTaluka("");
      return;
    }

    if (districtsList && districtsList.length) {
      const entry = districtsList.find((d) => d.district === selectedDistrict);
      if (entry) {
        setTalukas(
          Array.from(new Set(entry.talukas.map(String))).sort() as string[]
        );
        return;
      }
      // if district not found, clear
      setTalukas([]);
      setSelectedTaluka("");
      return;
    }

    // fallback: ask backend for talukas by district
    setTalukasLoading(true);
    fetch(
      `${API_BASE}/api/talukas?district=${encodeURIComponent(selectedDistrict)}`
    )
      .then((res) => res.json())
      .then((data) => {
        const arr = Array.isArray(data.talukas)
          ? data.talukas
          : Array.isArray(data)
          ? data
          : [];
        const list = arr.map(String).filter(Boolean);
        setTalukas(Array.from(new Set(list)).sort() as string[]);
      })
      .catch((err) => {
        console.error("Failed to fetch talukas", err);
        setTalukas([]);
      })
      .finally(() => setTalukasLoading(false));
  }, [selectedDistrict, API_BASE, districtsList]);

  function onFileChange(e: ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files) return;
    setImages(Array.from(files).slice(0, 6));
  }

  function handleContactChange(raw: string) {
    // keep digits only and limit to 10
    let digits = raw.replace(/\D/g, "").slice(0, 10);
    // if there are leading digits that are not in [6-9], strip them until we find a valid starter
    while (digits && !/^[6-9]/.test(digits)) {
      digits = digits.slice(1);
    }
    setContactNumber(digits);
    if (!digits)
      setContactError("Mobile must be 10 digits and start with 6,7,8 or 9");
    else setContactError(null);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setMessage(null);

    // validate Indian mobile number: starts with 6/7/8/9 and 10 digits
    const mobile = String(contactNumber || "").trim();
    const mobileRe = /^[6-9]\d{9}$/;
    if (!mobileRe.test(mobile)) {
      setMessage(
        "Enter a valid 10-digit Indian mobile number starting with 6,7,8 or 9"
      );
      setMessageType("error");
      return;
    }

    // derive owner info from localStorage if available
    let storedUser: any = null;
    try {
      const raw = localStorage.getItem("user");
      if (raw) storedUser = JSON.parse(raw);
    } catch (err) {
      storedUser = null;
    }

    // no authentication required for posting properties
    const payload = {
      title,
      owner_name: ownerName,
      owner_id: /* owner id from form or local storage */ undefined as any,
      district: selectedDistrict,
      taluka: selectedTaluka,
      city,
      contact_number: contactNumber,
      price,
      area_sqft: areaSqft,
      description,
    };

    // prefer owner info from local storage when present
    if (storedUser) {
      try {
        payload.owner_id =
          payload.owner_id || storedUser.id || storedUser._id || null;
        payload.owner_name =
          (payload.owner_name && String(payload.owner_name).trim()) ||
          storedUser.name ||
          storedUser.mobile ||
          payload.owner_name;
      } catch (e) {}
    }

    try {
      setLoading(true);
      const headers: any = {};
      const url = `${API_BASE}/api/properties`;
      let res: Response;
      if (images && images.length > 0) {
        // send multipart/form-data; do NOT set Content-Type header (browser will add boundary)
        const fd = new FormData();
        fd.append("title", title);
        fd.append("owner_name", ownerName);
        if (payload.owner_id) fd.append("owner_id", String(payload.owner_id));
        if (payload.owner_name)
          fd.append("owner_name", String(payload.owner_name));
        fd.append("listing_type", listingType);
        fd.append("district", selectedDistrict);
        fd.append("taluka", selectedTaluka);
        fd.append("city", city);
        fd.append("contact_number", contactNumber);
        fd.append("price", price);
        fd.append("area_sqft", areaSqft);
        fd.append("description", description);
        images.forEach((f) => fd.append("images", f));
        const auth = localStorage.getItem("token") || manualToken;
        const opts: any = { method: "POST", body: fd };
        if (auth) opts.headers = { Authorization: `Bearer ${auth}` };
        res = await fetch(url, opts);
      } else {
        headers["Content-Type"] = "application/json";
        const auth = localStorage.getItem("token") || manualToken;
        if (auth) headers["Authorization"] = `Bearer ${auth}`;
        res = await fetch(url, {
          method: "POST",
          headers,
          body: JSON.stringify(payload),
        });
      }

      const data = await res.json();
      if (res.ok && data && data.ok) {
        setMessage("Property saved");
        setMessageType("success");
        // show immediate browser alert as requested
        try {
          window.alert("Property added successfully");
        } catch (e) {}
        // reset
        setTitle("");
        setOwnerName("");
        setListingType("");
        setSelectedDistrict("");
        setSelectedTaluka("");
        setCity("");
        setContactNumber("");
        setPrice("");
        setAreaSqft("");
        setDescription("");
        setImages([]);
        setTimeout(() => setMessage(null), 2500);
      } else {
        setMessage(data && data.error ? data.error : "Failed to save property");
        setMessageType("error");
        try {
          window.alert("Failed to save property");
        } catch (e) {}
      }
    } catch (err) {
      console.error("Submit error", err);
      setMessage("Failed to submit");
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp() {
    setMessage(null);
    if (!otpMobile || !otpCode) {
      setMessage("Enter mobile and OTP");
      setMessageType("error");
      return;
    }
    try {
      setVerifyingOtp(true);
      const res = await fetch(`${API_BASE}/api/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile: otpMobile, otp: otpCode }),
      });
      const data = await res.json();
      if (res.ok && data && data.token) {
        localStorage.setItem("token", data.token);
        setToken(data.token);
        if (data.user) {
          try {
            localStorage.setItem("user", JSON.stringify(data.user));
          } catch (e) {}
        }
        setMessage("OTP verified — token saved");
        setMessageType("success");
      } else {
        setMessage(
          data && data.error ? String(data.error) : "OTP verify failed"
        );
        setMessageType("error");
      }
    } catch (err) {
      console.error("verify otp error", err);
      setMessage("OTP verify failed");
      setMessageType("error");
    } finally {
      setVerifyingOtp(false);
    }
  }

  const inputClass =
    "w-full p-3 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-teal-200";
  const labelClass = "block text-sm font-medium mb-1";

  // Scoped styles to ensure consistent UI even if Tailwind isn't loaded
  const scopedStyles = `
    .apf-root input, .apf-root select, .apf-root textarea { width: 100%; padding: 10px; border: 1px solid #ccc; border-radius: 6px; box-sizing: border-box; }
    .apf-root label { display: block; margin-bottom: 6px; font-weight: 600; }
    .apf-root .form-row { margin-bottom: 12px; }
    .apf-root .buttons { display: flex; gap: 12px; align-items: center; margin-top: 8px; }
    .apf-root .primary { background: linear-gradient(180deg,#06b6d4,#0596a6); color: #fff; padding: 10px 16px; border: none; border-radius: 8px; cursor: pointer; font-weight: 600; box-shadow: 0 2px 6px rgba(6,182,212,0.18); transition: transform .08s ease, box-shadow .08s ease; }
    .apf-root .primary:hover { transform: translateY(-1px); box-shadow: 0 6px 14px rgba(6,182,212,0.2); }
    .apf-root .primary:disabled { opacity: 0.6; cursor: not-allowed; transform: none; box-shadow: none; }
    .apf-root .secondary { padding: 9px 14px; border: 1px solid #d1d5db; border-radius: 8px; background: #fff; cursor: pointer; font-weight: 600; }
    .apf-root .secondary.yellow { background: linear-gradient(180deg,#fbbf24,#f59e0b); color:#1f2937; border-color:#f59e0b; }
    .apf-root .secondary.yellow:hover { filter:brightness(0.98); transform: translateY(-1px); }
    .apf-root .file-input { padding: 6px 0; }
    .apf-root .preview-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 8px; }
    .apf-root .preview-grid img { width: 100%; height: 80px; object-fit: cover; border-radius: 6px; }
    .apf-root .message { padding: 10px 12px; border-radius: 6px; margin-bottom: 8px; }
    .apf-root .message.success { background: #ecfdf5; color: #065f46; border: 1px solid #bbf7d0; }
    .apf-root .message.error { background: #fee2e2; color: #7f1d1d; border: 1px solid #fecaca; }
  `;

  return (
    <div className="max-w-2xl mx-auto mt-8 p-6 bg-white rounded shadow apf-root">
      <style>{scopedStyles}</style>
      <h2 className="text-xl font-semibold mb-4">Post a new property</h2>
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className={labelClass}>Title *</label>
          <input
            className={inputClass}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex: 2 BHK near market"
          />
        </div>

        <div>
          <label className={labelClass}>Owner name *</label>
          <input
            className={inputClass}
            value={ownerName}
            onChange={(e) => setOwnerName(e.target.value)}
            placeholder="Owner full name"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>District *</label>
            <select
              className={inputClass}
              value={selectedDistrict}
              onChange={(e) => {
                setSelectedDistrict(e.target.value);
                setSelectedTaluka("");
              }}
            >
              <option value="">
                {districtsLoading
                  ? "Loading districts..."
                  : "-- select district --"}
              </option>
              {districts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelClass}>Taluka *</label>
            <select
              className={
                inputClass +
                (!selectedDistrict || talukasLoading || talukas.length === 0
                  ? " opacity-70"
                  : "")
              }
              value={selectedTaluka}
              onChange={(e) => setSelectedTaluka(e.target.value)}
              disabled={
                !selectedDistrict || talukasLoading || talukas.length === 0
              }
            >
              <option value="">
                {!selectedDistrict
                  ? "Select district first"
                  : talukasLoading
                  ? "Loading talukas..."
                  : talukas.length
                  ? "-- select taluka --"
                  : "No talukas"}
              </option>
              {talukas.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>City</label>
            <input
              className={inputClass}
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="City / village"
            />
          </div>
          <div>
            <label className={labelClass}>Contact number *</label>
            <input
              className={inputClass}
              value={contactNumber}
              onChange={(e) => handleContactChange(e.target.value)}
              placeholder="10-digit mobile (starts with 6/7/8/9)"
            />
            {contactError && (
              <div style={{ color: "#b91c1c", marginTop: 6, fontSize: 13 }}>
                {contactError}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Price</label>
            <input
              className={inputClass}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Numeric"
            />
          </div>
          <div>
            <label className={labelClass}>Listing type</label>
            <select
              className={inputClass}
              value={listingType}
              onChange={(e) => setListingType(e.target.value as any)}
            >
              <option value="">Select</option>
              <option value="Buy">Buy</option>
              <option value="Sell">Sell</option>
              <option value="Rent">Rent</option>
              <option value="Commercial">Commercial</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>Area (sqft)</label>
            <input
              className={inputClass}
              value={areaSqft}
              onChange={(e) => setAreaSqft(e.target.value)}
              placeholder="Area"
            />
          </div>
        </div>

        <div>
          <label className={labelClass}>Images (max 6)</label>
          <input
            type="file"
            multiple
            accept="image/*"
            onChange={onFileChange}
          />
          {images.length > 0 && (
            <div className="mt-2 grid grid-cols-3 gap-2">
              {images.map((f, i) => (
                <div
                  key={i}
                  className="w-full h-24 bg-gray-100 rounded overflow-hidden"
                >
                  <img
                    src={URL.createObjectURL(f)}
                    alt="preview"
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <label className={labelClass}>Description</label>
          <textarea
            className="w-full p-3 border rounded"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
          />
        </div>

        {message && (
          <div
            className={`text-sm ${
              messageType === "error" ? "text-red-600" : "text-green-600"
            }`}
          >
            {message}
          </div>
        )}

        <div className="buttons">
          <button type="submit" disabled={loading} className="primary">
            {loading ? "Saving..." : "Save Property"}
          </button>
          <button
            type="button"
            onClick={() => {
              setTitle("");
              setOwnerName("");
              setListingType("");
              setSelectedDistrict("");
              setSelectedTaluka("");
              setCity("");
              setContactNumber("");
              setPrice("");
              setAreaSqft("");
              setDescription("");
              setImages([]);
            }}
            className="secondary yellow"
          >
            Clear
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddPropertyForm;
