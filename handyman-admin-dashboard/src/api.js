// Talks to the Handyman backend: login, requests and live updates.

// On a server, the dashboard and the API share one address (see Caddyfile).
const DEFAULT = process.env.NODE_ENV === "production" ? window.location.origin : "http://localhost:8000";
const BASE = (process.env.REACT_APP_API_URL || DEFAULT).replace(/\/$/, "");
const SESSION_KEY = "handyman-session";

export class ApiError extends Error {
  constructor(status, { code = "UNKNOWN", message, fields } = {}) {
    super(message || "Something went wrong. Please try again.");
    this.status = status;
    this.code = code;
    this.fields = fields || {};
  }
}

// --- Session ---------------------------------------------------------------

const endListeners = new Set();

/** Calls back when the person is logged out, here or in another tab. */
export function onSessionEnd(callback) {
  endListeners.add(callback);
  return () => endListeners.delete(callback);
}

function loadSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
}

export const hasSession = () => Boolean(loadSession());

function saveSession(tokens) {
  localStorage.setItem(SESSION_KEY, JSON.stringify({
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    expiresAt: Date.now() + tokens.expiresIn * 1000,
  }));
}

function endSession() {
  localStorage.removeItem(SESSION_KEY);
  closeLive();
  endListeners.forEach((callback) => callback());
}

window.addEventListener("storage", (event) => {
  if (event.key === SESSION_KEY && !event.newValue) endSession();
});

// --- Requests --------------------------------------------------------------

async function send(method, path, { params, body, token } = {}) {
  const url = new URL(`${BASE}/v1${path}`);
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, value);
  });
  let response;
  const isForm = body instanceof FormData; // the browser sets its content type
  try {
    response = await fetch(url, {
      method,
      headers: {
        ...(body !== undefined && !isForm && { "Content-Type": "application/json" }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body === undefined || isForm ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, { code: "OFFLINE", message: "Can't reach the server. Check your connection and try again." });
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(response.status, data?.error);
  return data;
}

// Each refresh token works once, so only one tab may use it at a time.
const withRefreshLock = (work) => (
  navigator.locks ? navigator.locks.request("handyman-refresh", work) : work()
);
let refreshing = null;

async function refresh(staleToken) {
  refreshing = refreshing || withRefreshLock(async () => {
    const session = loadSession();
    if (!session) throw new ApiError(401, { code: "NOT_LOGGED_IN", message: "Please log in." });
    if (session.accessToken !== staleToken) return session.accessToken; // another tab already did it
    try {
      const tokens = await send("POST", "/auth/refresh", { body: { refreshToken: session.refreshToken } });
      if (!loadSession()) throw new ApiError(401, { code: "NOT_LOGGED_IN", message: "Please log in." });
      saveSession(tokens);
      return tokens.accessToken;
    } catch (error) {
      if (error.status === 401) endSession();
      throw error;
    }
  }).finally(() => { refreshing = null; });
  return refreshing;
}

async function freshToken() {
  const session = loadSession();
  if (!session) throw new ApiError(401, { code: "NOT_LOGGED_IN", message: "Please log in." });
  return session.expiresAt - Date.now() > 30_000 ? session.accessToken : refresh(session.accessToken);
}

async function request(method, path, options) {
  const token = await freshToken();
  try {
    return await send(method, path, { ...options, token });
  } catch (error) {
    if (error.status !== 401) throw error;
    return send(method, path, { ...options, token: await refresh(token) });
  }
}

export const get = (path, params) => request("GET", path, { params });
export const post = (path, body = {}) => request("POST", path, { body });
export const put = (path, body) => request("PUT", path, { body });
export const patch = (path, body) => request("PATCH", path, { body });
export const remove = (path) => request("DELETE", path);

export function upload(path, file, params) {
  const body = new FormData();
  body.append("file", file);
  return request("POST", path, { body, params });
}

/** Every row of a paged list, for reports. */
export async function getAll(path, params) {
  const rows = new Map();
  for (let offset = 0; ; offset += 100) {
    const { items, total } = await get(path, { ...params, limit: 100, offset });
    items.forEach((item) => rows.set(item.id, item));
    if (items.length < 100 || offset + 100 >= total) return [...rows.values()];
  }
}

// --- Logging in ------------------------------------------------------------

/** The logged-in staff member, or an error if this account isn't staff. */
export async function loadMe() {
  const me = await get("/me");
  if (!me.staffRole) {
    await logout();
    throw new ApiError(403, { code: "NOT_STAFF", message: "This account does not have dashboard access." });
  }
  return me;
}

export async function login(email, password) {
  saveSession(await send("POST", "/auth/login", { body: { email, password } }));
  return loadMe();
}

export async function logout() {
  try {
    await post("/auth/logout");
  } catch {
    // Logging out here matters more than telling the server.
  }
  endSession();
}

export const sendPasswordCode = (email) => send("POST", "/auth/password/forgot", { body: { email } });

export async function resetPassword(codeId, code, password) {
  saveSession(await send("POST", "/auth/password/reset", { body: { codeId, code, password } }));
  return loadMe();
}

export const checkInvite = (token) => send("POST", "/auth/invite", { body: { token } });

export async function acceptInvite(token, password) {
  saveSession(await send("POST", "/auth/invite/accept", { body: { token, password } }));
  return loadMe();
}

// --- Live updates ----------------------------------------------------------

const liveListeners = new Set();
let socket = null;
let retryTimer = null;
let retries = 0;

function closeLive() {
  clearTimeout(retryTimer);
  retryTimer = null;
  const old = socket;
  socket = null;
  old?.close();
}

function retryLive() {
  if (retryTimer || !liveListeners.size || !hasSession()) return;
  retryTimer = setTimeout(() => {
    retryTimer = null;
    openLive();
  }, Math.min(30_000, 1000 * 2 ** retries));
  retries += 1;
}

async function openLive() {
  if (socket || !hasSession()) return;
  const current = new WebSocket(`${BASE.replace(/^http/, "ws")}/v1/ws`);
  socket = current;
  current.onopen = async () => {
    try {
      current.send(JSON.stringify({ token: await freshToken() }));
    } catch {
      current.close();
    }
  };
  current.onmessage = ({ data }) => {
    const event = JSON.parse(data);
    // "ready" also follows a dropped connection, when updates may have been missed.
    if (event.type === "ready") retries = 0;
    liveListeners.forEach((callback) => callback(event));
  };
  current.onclose = () => {
    if (socket !== current) return;
    socket = null;
    retryLive();
  };
}

export function onLive(callback) {
  liveListeners.add(callback);
  if (!retryTimer) openLive();
  return () => liveListeners.delete(callback);
}
