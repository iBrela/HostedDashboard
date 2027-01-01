import * as api from "./api";

const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });
const tokens = (name) => ({ accessToken: `access-${name}`, refreshToken: `refresh-${name}`, expiresIn: 900 });
const save = (name, expiresAt = Date.now() + 900_000) => localStorage.setItem(
  "handyman-session", JSON.stringify({ ...tokens(name), expiresAt })
);
const calls = (path) => global.fetch.mock.calls.filter(([url]) => String(url).includes(path));

beforeEach(() => {
  localStorage.clear();
  global.fetch = jest.fn();
});

test("renews an old login once, even when several requests need it", async () => {
  save("old", Date.now() - 1);
  global.fetch.mockImplementation(async (url) => reply(200, String(url).includes("/auth/refresh") ? tokens("new") : { ok: true }));
  await Promise.all([api.get("/a"), api.get("/b"), api.get("/c")]);
  expect(calls("/auth/refresh")).toHaveLength(1);
  expect(calls("/v1/b")[0][1].headers.Authorization).toBe("Bearer access-new");
});

test("renews and tries again when the server turns the token down", async () => {
  save("old");
  global.fetch.mockImplementation(async (url, { headers }) => {
    if (String(url).includes("/auth/refresh")) return reply(200, tokens("new"));
    return headers.Authorization === "Bearer access-new" ? reply(200, { done: true }) : reply(401, {});
  });
  expect(await api.get("/a")).toEqual({ done: true });
});

test("logs out when the login can't be renewed, but not when the server is unreachable", async () => {
  const ended = jest.fn();
  const stop = api.onSessionEnd(ended);
  save("old", Date.now() - 1);
  global.fetch.mockRejectedValue(new TypeError("offline"));
  await expect(api.get("/a")).rejects.toMatchObject({ code: "OFFLINE" });
  expect(api.hasSession()).toBe(true);

  global.fetch.mockResolvedValue(reply(401, { error: { code: "NOT_LOGGED_IN", message: "Please log in." } }));
  await expect(api.get("/a")).rejects.toMatchObject({ status: 401 });
  expect(api.hasSession()).toBe(false);
  expect(ended).toHaveBeenCalledTimes(1);
  stop();
});

test("refuses people who aren't staff", async () => {
  global.fetch.mockImplementation(async (url) => reply(200, String(url).includes("/auth/login") ? tokens("x") : { staffRole: null }));
  await expect(api.login("a@example.com", "password")).rejects.toMatchObject({ code: "NOT_STAFF" });
  expect(api.hasSession()).toBe(false);
});

test("gathers every page of a list", async () => {
  save("now");
  const people = Array.from({ length: 150 }, (_, id) => ({ id }));
  global.fetch.mockImplementation(async (url) => {
    const offset = Number(new URL(url).searchParams.get("offset"));
    return reply(200, { items: people.slice(offset, offset + 100), total: 150 });
  });
  expect(await api.getAll("/admin/people")).toHaveLength(150);
});

test("sends a file as a form, without a content type of its own", async () => {
  save("now");
  global.fetch.mockResolvedValue(reply(200, { rows: [] }));
  await api.upload("/admin/handyman-list/upload", new File(["a"], "a.csv"), { apply: false });
  const [url, { body, headers }] = global.fetch.mock.calls[0];
  expect(String(url)).toContain("apply=false");
  expect(body.get("file").name).toBe("a.csv");
  expect(headers).not.toHaveProperty("Content-Type");
});
