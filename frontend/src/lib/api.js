const BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
const TOKEN_KEY = "libaas_token";

// "Keep me signed in" saves the token in localStorage (stays after the browser closes).
// Without it the token goes in sessionStorage (gone when the browser or tab closes).
export function getToken() {
  try { return sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY); } catch { return null; }
}
export function setToken(token, remember = false) {
  try {
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_KEY);
    if (token) (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
  } catch { /* storage not available */ }
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

function errorMessage(data, status) {
  const detail = data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail.length) {
    // Validation errors from FastAPI: show the first one in plain words
    const first = detail[0];
    const field = first.loc?.slice(1).join(" ") || "";
    return field ? `${field}: ${first.msg}` : first.msg;
  }
  if (status === 0) return "Cannot reach the server. Is the backend running?";
  return "Something went wrong. Please try again.";
}

async function request(path, { method = "GET", body, form, formData, auth = true } = {}) {
  const headers = {};
  const token = getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let payload;
  if (form) {
    headers["Content-Type"] = "application/x-www-form-urlencoded";
    payload = new URLSearchParams(form).toString();
  } else if (formData) {
    payload = formData;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(BASE + path, { method, headers, body: payload });
  } catch {
    throw new ApiError(errorMessage(null, 0), 0);
  }

  if (res.status === 204) return null;
  let data = null;
  try { data = await res.json(); } catch { /* no body */ }

  if (!res.ok) {
    if (res.status === 401 && auth && token) {
      setToken(null);
      window.dispatchEvent(new Event("libaas:unauthorized"));
    }
    throw new ApiError(errorMessage(data, res.status), res.status);
  }
  return data;
}

export const api = {
  get: (path, opts) => request(path, opts),
  post: (path, body, opts) => request(path, { method: "POST", body, ...opts }),
  put: (path, body, opts) => request(path, { method: "PUT", body, ...opts }),
  del: (path, opts) => request(path, { method: "DELETE", ...opts }),
  login: (email, password) =>
    request("/auth/login", { method: "POST", form: { username: email, password }, auth: false }),
  upload: (file) => {
    const formData = new FormData();
    formData.append("file", file);
    return request("/admin/upload", { method: "POST", formData });
  },
};

/** Uploaded images are served by the backend; other URLs are used as they are. */
export function imageUrl(url) {
  if (!url) return null;
  if (url.startsWith("/uploads")) return BASE + url;
  return url;
}

/** Builds a query string and skips empty values. */
export function qs(params) {
  const p = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "" && v !== false) p.set(k, String(v));
  });
  const s = p.toString();
  return s ? `?${s}` : "";
}