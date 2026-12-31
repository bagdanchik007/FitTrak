import test from "node:test";
import assert from "node:assert/strict";
import { apiFetch } from "../src/api/client.ts";
import { getAccessToken, setTokens, clearTokens } from "../src/lib/auth.ts";

function setup(t, fetch) {
  const values = new Map();
  const storage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const original = globalThis.fetch;
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      setItem: (k, v) => values.set(k, v),
      getItem: (k) => values.get(k) ?? null,
      removeItem: (k) => values.delete(k),
    },
  });
  globalThis.fetch = fetch;
  t.after(() => {
    globalThis.fetch = original;
    if (storage) Object.defineProperty(globalThis, "localStorage", storage);
    else delete globalThis.localStorage;
  });
  setTokens("old", "old-refresh");
}
test("a late unauthorized diary write cannot be repeated under another account", async (t) => {
  let calls = 0;
  setup(t, async () => {
    calls++;
    setTokens("new", "new-refresh");
    return new Response(null, { status: 401 });
  });
  await assert.rejects(
    apiFetch("/daily/sample/meals", { method: "POST" }),
    /Sitzung/,
  );
  assert.equal(calls, 1);
  assert.equal(getAccessToken(), "new");
});
test("logout while refreshing cannot restore the session", async (t) => {
  setup(t, async (url) => {
    if (url.endsWith("/refresh")) {
      clearTokens();
      return Response.json({
        access_token: "late",
        refresh_token: "late-refresh",
      });
    }
    return new Response(null, { status: 401 });
  });
  await assert.rejects(apiFetch("/users/me"), /Sitzung/);
  assert.equal(getAccessToken(), null);
});
test("temporary provider failures preserve the session", async (t) => {
  setup(
    t,
    async (url) =>
      new Response(null, { status: url.endsWith("/refresh") ? 503 : 401 }),
  );
  await assert.rejects(apiFetch("/users/me"), /erreichbar/);
  assert.equal(getAccessToken(), "old");
});
test("parallel requests share one token refresh", async (t) => {
  let refreshes = 0;
  setup(t, async (url, o) => {
    if (url.endsWith("/refresh")) {
      refreshes++;
      return Response.json({
        access_token: "next",
        refresh_token: "next-refresh",
      });
    }
    return o.headers.get("Authorization") === "Bearer next"
      ? Response.json(true)
      : new Response(null, { status: 401 });
  });
  assert.deepEqual(await Promise.all([apiFetch("/a"), apiFetch("/b")]), [
    true,
    true,
  ]);
  assert.equal(refreshes, 1);
});
