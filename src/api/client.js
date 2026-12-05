// Set VITE_API_URL (e.g. http://localhost:4000) to use the backend in server/.
// Left empty, the app keeps working fully in the browser with localStorage.
export const API_URL = String(import.meta.env?.VITE_API_URL || "").replace(/\/$/, "");
export const apiEnabled = API_URL !== "";

const TOKEN_KEY = "shopnest_token";

export const getToken = () => {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
};
export const setToken = (t) => {
  try { localStorage.setItem(TOKEN_KEY, t); } catch { /* storage unavailable */ }
};
export const clearToken = () => {
  try { localStorage.removeItem(TOKEN_KEY); } catch { /* storage unavailable */ }
};

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.status = status;
  }
}

export async function api(path, { method = "GET", body } = {}) {
  const token = getToken();
  let res;
  try {
    res = await fetch(API_URL + path, {
      method,
      headers: { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Cannot reach the server. Please try again.");
  }
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) {
    // An expired or invalid session: let the app log the user out.
    if (res.status === 401 && token && typeof window !== "undefined") window.dispatchEvent(new Event("shopnest:unauthorized"));
    throw new ApiError(data?.error || "Request failed.", res.status);
  }
  return data;
}

// Runs an API call and returns { ok: true, data } or { ok: false, error } instead of throwing.
export async function attempt(fn) {
  try {
    return { ok: true, data: await fn() };
  } catch (e) {
    return { ok: false, error: e instanceof ApiError ? e.message : "Something went wrong." };
  }
}
