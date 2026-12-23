const BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";

let accessToken = null;
let refreshing = null;

async function raw(path, { method = "GET", body } = {}) {
  const isForm = body instanceof FormData;
  const res = await fetch(`${BASE}${path}`, {
    method,
    credentials: "include",
    headers: {
      ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
      ...(body && !isForm && { "Content-Type": "application/json" }),
    },
    body: body && !isForm ? JSON.stringify(body) : body,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const fields = Object.values(json.details?.fieldErrors || {}).flat().join(". ");
    throw Object.assign(new Error(fields || json.message || "Request failed."), { status: res.status });
  }
  if (json.data?.accessToken) accessToken = json.data.accessToken;
  return json.data;
}

// One refresh at a time: the server rotates the refresh token on every use.
export function restoreSession() {
  refreshing ??= raw("/auth/refresh", { method: "POST" }).finally(() => (refreshing = null));
  return refreshing;
}

export async function api(path, options) {
  try {
    return await raw(path, options);
  } catch (error) {
    if (error.status !== 401 || path.startsWith("/auth/")) throw error;
    await restoreSession();
    return raw(path, options);
  }
}