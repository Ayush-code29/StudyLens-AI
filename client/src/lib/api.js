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

export async function logout() {
  await raw("/auth/logout", { method: "POST" });
  accessToken = null;
}

// POST that reads a Server-Sent Events answer and reports each event.
export async function streamApi(path, body, { onEvent, signal } = {}) {
  const request = () =>
    fetch(`${BASE}${path}`, {
      method: "POST",
      credentials: "include",
      signal,
      headers: {
        "Content-Type": "application/json",
        ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
      },
      body: JSON.stringify(body),
    });

  let res = await request();
  if (res.status === 401) {
    await restoreSession();
    res = await request();
  }

  if (!res.ok) {
    const json = await res.json().catch(() => ({}));
    throw new Error(json.message || "Request failed.");
  }

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  let finished = false;

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    const blocks = buffer.split("\n\n");
    buffer = blocks.pop();

    for (const block of blocks) {
      if (!block.startsWith("data: ")) continue;
      const event = JSON.parse(block.slice(6));
      if (event.type === "error") throw new Error(event.message);
      if (event.type === "done") finished = true;
      onEvent(event);
    }
  }

  if (!finished) throw new Error("The connection was lost. Please try again.");
}