import { API_URL } from "../config";

const TOKEN_KEY = "lc_token";

function extractErrorMessage(data, fallback) {
  if (!data) return fallback;
  if (typeof data.message === "string" && data.message) return data.message;
  if (Array.isArray(data.detail)) {
    const msgs = data.detail
      .map((item) => {
        if (typeof item === "string") return item;
        if (item?.msg) {
          const loc = Array.isArray(item.loc)
            ? item.loc.filter((part) => part !== "body").join(".")
            : "";
          return loc ? `${loc}: ${item.msg}` : item.msg;
        }
        return null;
      })
      .filter(Boolean);
    if (msgs.length > 0) return msgs.join(", ");
  }
  if (typeof data.detail === "string" && data.detail) return data.detail;
  return fallback;
}

export async function apiFetch(
  path,
  { method = "GET", json, form, auth = true } = {}
) {
  const headers = {};
  let body;

  if (json !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(json);
  } else if (form !== undefined) {
    headers["Content-Type"] = "application/x-www-form-urlencoded";
    body = new URLSearchParams(form).toString();
  }

  if (auth) {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body,
  });

  let data = null;
  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    data = await res.json().catch(() => null);
  }

  if (!res.ok) {
    if (auth && res.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event("lc:unauthorized"));
    }

    const err = new Error(
      extractErrorMessage(data, res.statusText || "Request failed")
    );
    err.code = data?.error_code || null;
    err.status = res.status;
    throw err;
  }

  return data;
}

