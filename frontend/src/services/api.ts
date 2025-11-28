import axios from "axios";

export const api = axios.create({
  baseURL: (import.meta.env.VITE_API_URL as string) || "http://localhost:5000"
});

function authHeaders() {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// Base URL (set VITE_BACKEND_URL in frontend env to use absolute backend origin, e.g. http://localhost:5000)
const BASE_URL = (typeof import.meta !== 'undefined' && (import.meta as any).env && (import.meta as any).env.VITE_BACKEND_URL) || 'http://localhost:5000';
function apiUrl(path: string) {
  return BASE_URL ? `${BASE_URL}${path}` : path;
}

/* Auth */
export async function registerUser(payload: { name?: string; email: string; password: string; mobileNumber?: string }) {
  const res = await fetch(apiUrl('/api/users/register'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw data;
  return data;
}
export async function loginUser(payload: { email: string; password: string }) {
  const res = await fetch(apiUrl('/api/users/login'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw data;
  // store token (if provided) in localStorage for authHeaders to use
  const token = data?.token || data?.accessToken || (data?.data && (data.data.token || data.data.accessToken));
  if (token) {
    localStorage.setItem('token', token);
  }
  return data;
}
export async function loginAdmin(payload: { email: string; password: string }) {
  // --- CHANGE MADE HERE: Using '/api/admin/login' endpoint ---
  const res = await fetch(apiUrl('/api/admin/login'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = await res.json();

  if (!res.ok) throw data;

  // Store token (if provided) in localStorage
  const token = data?.token || data?.accessToken || (data?.data && (data.data.token || data.data.accessToken));
  
  if (token) {
    // Optional: Use a different key for admin tokens if you need to distinguish
    // localStorage.setItem('adminToken', token); 
    
    // Using the same 'token' key is common if you only store one session
    localStorage.setItem('token', token);
  }

  return data;
}
export async function sendOtp(mobile: string) {
  const res = await fetch(apiUrl('/api/users/send-otp'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mobile }),
  });
  const data = await res.json();
  if (!res.ok) throw data;
  return data; // may include dev otp in dev mode
}
export async function verifyOtp(mobile: string, code: string) {
  const res = await fetch(apiUrl('/api/users/verify-otp'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mobile, code }),
  });
  const data = await res.json();
  if (!res.ok) throw data;
  return data;
}

/* Properties */
const envBase = (import.meta && import.meta.env && import.meta.env.VITE_API_URL) || '';
const API_BASE = envBase || `${window.location.protocol}//${window.location.hostname}:5000`;

export async function getProperties() {
  const url = `${API_BASE}/api/properties`;
  console.log('getProperties fetching', url);
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error('Failed to fetch properties');
  const data = await res.json();
  return data.properties || data || [];
}

export async function getPropertyById(id: string) {
  const resp = await api.get(`/properties/${id}`);
  return resp.data;
}
export async function postProperty(payload: any) {
  let options = {};
  if (payload instanceof FormData) {
    options = { method: 'POST', body: payload };
  } else {
    options = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    };
  }

  const res = await fetch(`${API_BASE}/api/properties`, options);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to post property');
  }
  return res.json();
}

/* Admin endpoints */
export async function getPendingProperties() {
  const resp = await api.get("/admin/pending", { headers: authHeaders() });
  return resp.data;
}
export async function approvePropertyByAdmin(id: string) {
  const resp = await api.post(`/admin/approve/${id}`, {}, { headers: authHeaders() });
  return resp.data;
}
export async function rejectPropertyByAdmin(id: string, reason?: string) {
  const resp = await api.post(`/admin/reject/${id}`, { reason }, { headers: authHeaders() });
  return resp.data;
}
export async function verifyPropertyByAdmin(id: string) {
  const resp = await api.post(`/admin/verify/${id}`, {}, { headers: authHeaders() });
  return resp.data;
}
export async function deletePropertyByAdmin(id: string) {
  const resp = await api.delete(`/admin/property/${id}`, { headers: authHeaders() });
  return resp.data;
}
export async function listUsersAdmin() {
  const resp = await api.get("/admin/users", { headers: authHeaders() });
  return resp.data;
}
export async function deleteUserAdmin(id: string) {
  const resp = await api.delete(`/admin/user/${id}`, { headers: authHeaders() });
  return resp.data;
}