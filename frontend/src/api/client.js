const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, "") || "http://localhost:8000";

export function resolveImageUrl(url) {
  if (!url) return "/placeholder-book.svg";
  if (url.startsWith("/media/")) {
    return `${API_BASE_URL}${url}`;
  }
  return url;
}

function getCookie(name) {
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split("=")[1]) : null;
}

export class ApiError extends Error {
  constructor(message, status, data = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

async function request(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(!isFormData && options.body ? { "Content-Type": "application/json" } : {}),
    ...options.headers,
  };

  if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    const csrf = getCookie("csrf_token");
    if (csrf) {
      headers["X-CSRF-Token"] = csrf;
    }
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      method,
      headers,
      credentials: "include",
    });
  } catch {
    throw new ApiError("Unable to reach the server. Please check your connection.", 0);
  }

  let data = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    data = await response.json();
  }

  if (!response.ok) {
    let message = "Something went wrong. Please try again.";
    if (data?.detail) {
      if (typeof data.detail === "string") {
        message = data.detail;
      } else if (Array.isArray(data.detail) && data.detail.length > 0) {
        message = data.detail[0]?.msg || message;
      }
    }
    throw new ApiError(message, response.status, data);
  }

  return data;
}

function buildQuery(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      sp.set(key, String(value));
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

export const authApi = {
  signup: (payload) =>
    request("/api/auth/signup", { method: "POST", body: JSON.stringify(payload) }),
  login: (payload) =>
    request("/api/auth/login", { method: "POST", body: JSON.stringify(payload) }),
  me: () => request("/api/auth/me"),
  logout: () => request("/api/auth/logout", { method: "POST" }),
};

export const productsApi = {
  list: (params) => request(`/api/products${buildQuery(params)}`),
  get: (id) => request(`/api/products/${id}`),
  create: (payload) =>
    request("/api/products", { method: "POST", body: JSON.stringify(payload) }),
  update: (id, payload) =>
    request(`/api/products/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  remove: (id) => request(`/api/products/${id}`, { method: "DELETE" }),
};

export const categoriesApi = {
  list: () => request("/api/categories"),
  create: (payload) =>
    request("/api/categories", { method: "POST", body: JSON.stringify(payload) }),
  update: (id, payload) =>
    request(`/api/categories/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  remove: (id) => request(`/api/categories/${id}`, { method: "DELETE" }),
};

export const usersApi = {
  list: (params) => request(`/api/users${buildQuery(params)}`),
  remove: (id) => request(`/api/users/${id}`, { method: "DELETE" }),
};

export const adminApi = {
  stats: () => request("/api/admin/dashboard/stats"),
};

export const imagesApi = {
  upload: (file) => {
    const formData = new FormData();
    formData.append("file", file);
    return request("/api/images/upload", {
      method: "POST",
      body: formData,
    });
  },
};
