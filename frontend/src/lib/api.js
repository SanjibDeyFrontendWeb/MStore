/**
 * Thin fetch wrapper around the MStore REST API.
 *  - attaches "Authorization: Bearer <accessToken>" automatically
 *  - on 401 TOKEN_EXPIRED → silently refreshes the token pair once and retries
 *  - throws ApiError(message, status, details) so the UI can show the API's own messages
 */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api").replace(/\/$/, "");

const KEYS = { access: "mstore_access", refresh: "mstore_refresh", user: "mstore_user" };

export class ApiError extends Error {
  constructor(message, status = 0, details = [], code) {
    super(message);
    this.status = status;
    this.details = details || [];
    this.code = code;
  }
  /** { fieldName: "message" } for inline form errors */
  get fields() {
    return Object.fromEntries(this.details.map((d) => [d.field, d.message]));
  }
}

const isBrowser = () => typeof window !== "undefined";

export const tokenStore = {
  get access() { return isBrowser() ? localStorage.getItem(KEYS.access) : null; },
  get refresh() { return isBrowser() ? localStorage.getItem(KEYS.refresh) : null; },
  get user() {
    if (!isBrowser()) return null;
    try { return JSON.parse(localStorage.getItem(KEYS.user)); } catch { return null; }
  },
  save({ accessToken, refreshToken, user }) {
    if (accessToken) localStorage.setItem(KEYS.access, accessToken);
    if (refreshToken) localStorage.setItem(KEYS.refresh, refreshToken);
    if (user) localStorage.setItem(KEYS.user, JSON.stringify(user));
  },
  clear() {
    Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
  },
};

let refreshPromise = null;

async function refreshTokens() {
  const refreshToken = tokenStore.refresh;
  if (!refreshToken) throw new ApiError("Session expired", 401);
  if (!refreshPromise) {
    // shoppers and staff live in different collections, so they refresh at different endpoints
    const path = tokenStore.user?.role === 'customer' ? '/customer/refresh' : '/auth/refresh';
    refreshPromise = fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    })
      .then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new ApiError(json.message || "Session expired", res.status);
        tokenStore.save(json.data);
        return json.data;
      })
      .finally(() => { refreshPromise = null; });
  }
  return refreshPromise;
}

function toQuery(query) {
  if (!query) return "";
  const params = new URLSearchParams();
  Object.entries(query).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") params.set(k, String(v));
  });
  const s = params.toString();
  return s ? `?${s}` : "";
}

export async function api(path, { method = "GET", body, query, retry = true, signal } = {}) {
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = tokenStore.access;
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_URL}${path}${toQuery(query)}`, {
      method, headers, signal,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    if (err?.name === "AbortError") throw err;
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  }

  const json = await res.json().catch(() => ({}));

  if (res.status === 401 && json.code === "TOKEN_EXPIRED" && retry) {
    try {
      await refreshTokens();
      return api(path, { method, body, query, retry: false, signal });
    } catch {
      forceLogout();
      throw new ApiError("Your session has expired — please sign in again.", 401);
    }
  }

  if (!res.ok) {
    if (res.status === 401 && token) forceLogout();
    throw new ApiError(json.message || `Request failed (${res.status})`, res.status, json.details, json.code);
  }
  return json;
}

/**
 * Download a file (e.g. an invoice PDF) from an authenticated endpoint and save it.
 * Same auth + one silent refresh as api().
 */
export async function download(path, fallbackName = "download", retry = true) {
  const token = tokenStore.access;
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  } catch {
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  }
  if (!res.ok) {
    const json = await res.json().catch(() => ({}));
    if (res.status === 401 && json.code === "TOKEN_EXPIRED" && retry) {
      await refreshTokens();
      return download(path, fallbackName, false);
    }
    throw new ApiError(json.message || `Download failed (${res.status})`, res.status);
  }
  const name = /filename="?([^";]+)"?/.exec(res.headers.get("content-disposition") || "")?.[1] || fallbackName;
  const url = URL.createObjectURL(await res.blob());
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return name;
}

function forceLogout() {
  if (!isBrowser()) return;
  tokenStore.clear();
  window.dispatchEvent(new Event("mstore:logout"));
}
