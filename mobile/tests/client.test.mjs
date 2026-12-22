import { test } from "node:test";
import assert from "node:assert/strict";
import { Client, endpoint, Offline } from "../src/client.ts";
const base = "https://fit.example/api/v1";
const original = global.fetch;
function setup(t) {
  t.after(() => {
    global.fetch = original;
  });
  let value = null,
    signed = false;
  const client = new Client(
    base,
    {
      get: async () => value,
      store: async (s) => {
        value = s;
      },
      clear: async () => {
        value = null;
      },
    },
    (x) => (signed = x),
  );
  return { client, state: () => ({ value, signed }) };
}
const pair = { access_token: "test-access", refresh_token: "test-refresh" };
test("registration uses the existing form login and binds storage to the server", async (t) => {
  const { client, state } = setup(t);
  const calls = [];
  global.fetch = async (url, options) => {
    calls.push(url);
    if (url.endsWith("/register")) {
      assert.equal(JSON.parse(options.body).full_name, "Test");
      return Response.json({}, { status: 201 });
    }
    assert.equal(new URLSearchParams(options.body).get("username"), "test+fit@example.com");
    return Response.json(pair);
  };
  await client.login("test+fit@example.com", "test", "Test");
  assert.deepEqual(calls, [base + "/auth/register", base + "/auth/login"]);
  assert.equal(state().signed, true);
  assert.equal(JSON.parse(state().value).base, base);
});
test("failed login never stores a session", async (t) => {
  const { client, state } = setup(t);
  global.fetch = async () => new Response(null, { status: 401 });
  await assert.rejects(client.login("test@example.com", "test"), /Passwort falsch/);
  assert.deepEqual(state(), { signed: false, value: null });
});
test("production requires HTTPS", () => {
  assert.throws(() => endpoint("http://example.org", false));
  assert.equal(endpoint(base + "/", false), base);
});
test("secure restore and concurrent refresh", async (t) => {
  const { client, state } = setup(t);
  let count = 0;
  global.fetch = async (url, options) => {
    if (url.endsWith("/login")) return Response.json(pair);
    if (url.endsWith("/refresh")) {
      count++;
      return Response.json({ access_token: "next", refresh_token: "rotated" });
    }
    return options.headers.Authorization === "Bearer next"
      ? Response.json({ ok: true })
      : new Response(null, { status: 401 });
  };
  await client.login("test@example.com", "test");
  await client.restore();
  await Promise.all([client.api("/users/me"), client.api("/goals")]);
  assert.equal(count, 1);
  assert.equal(JSON.parse(state().value).refresh_token, "rotated");
  const live = await client.live();
  assert.equal(live.url, "wss://fit.example/api/v1/ws/live-session");
  assert.equal(live.headers.Authorization, "Bearer next");
  await client.logout();
  assert.deepEqual(state(), { signed: false, value: null });
});
test("network failure allows session reads only and logout clears them", async (t) => {
  const { client } = setup(t);
  global.fetch = async () => Response.json(pair);
  await client.login("a", "b");
  await client.read("day", async () => 42);
  global.fetch = async () => {
    throw Error();
  };
  assert.deepEqual(await client.read("day", () => client.api("/day")), {
    data: 42,
    offline: true,
  });
  await assert.rejects(client.api("/day", "POST", {}), Offline);
  await client.logout();
  await assert.rejects(
    client.read("day", async () => {
      throw new Offline();
    }),
  );
});
test("validation and expired session", async (t) => {
  const { client, state } = setup(t);
  global.fetch = async () => Response.json(pair);
  await client.login("a", "b");
  global.fetch = async () => new Response(null, { status: 422 });
  await assert.rejects(client.api("/steps"), /Eingaben/);
  global.fetch = async () => new Response(null, { status: 401 });
  await assert.rejects(client.api("/me"), /abgelaufen/);
  assert.equal(state().signed, false);
});
