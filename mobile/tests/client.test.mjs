import { test } from "node:test";
import assert from "node:assert/strict";
import { Client, endpoint, Offline, apiBase } from "../src/client.ts";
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
    assert.equal(
      new URLSearchParams(options.body).get("username"),
      "test+fit@example.com",
    );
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
  await assert.rejects(
    client.login("test@example.com", "test"),
    /Passwort falsch/,
  );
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

test("USB build is isolated from cloud and cannot be redirected", async () => {
  assert.equal(apiBase("", false, true), "http://127.0.0.1:8000/api/v1");
  assert.throws(() => apiBase(base, false, true));
  assert.throws(() => apiBase("http://127.0.0.1:8000/api/v1", false, false));
  const { default: config } = await import("../app.config.js");
  const env = { ...process.env };
  try {
    for (const k of [
      "EAS_BUILD_PROFILE",
      "EAS_BUILD",
      "EXPO_PUBLIC_API_URL",
      "GOOGLE_SERVICES_JSON",
    ])
      delete process.env[k];
    process.env.EXPO_PUBLIC_FITTRACK_USB = "1";
    const usb = config({ config: {} });
    assert.equal(usb.android.package, "de.fittrak.fittrack.usb");
    assert.ok(usb.plugins.includes("./withUsb"));
    assert.deepEqual(usb.android.blockedPermissions, [
      "android.permission.SYSTEM_ALERT_WINDOW",
    ]);
    process.env.EAS_BUILD_PROFILE = "production";
    process.env.EXPO_PUBLIC_API_URL = base;
    assert.throws(() => config({ config: {} }));
    delete process.env.EXPO_PUBLIC_FITTRACK_USB;
    const standard = config({ config: {} });
    assert.equal(standard.android.package, "de.fittrak.fittrack");
    assert.ok(!standard.plugins.includes("./withUsb"));
    assert.deepEqual(
      standard.android.blockedPermissions,
      usb.android.blockedPermissions,
    );
  } finally {
    for (const k of [
      "EAS_BUILD_PROFILE",
      "EAS_BUILD",
      "EXPO_PUBLIC_API_URL",
      "GOOGLE_SERVICES_JSON",
      "EXPO_PUBLIC_FITTRACK_USB",
    ])
      if (env[k] === undefined) delete process.env[k];
      else process.env[k] = env[k];
  }
});

test("wait for a cold API without automatically replaying writes", async (t) => {
  const { client } = setup(t);
  const timers = [];
  const timeout = global.setTimeout;
  const now = Date.now;
  let clock = 1_000_000;
  t.after(() => {
    global.setTimeout = timeout;
    Date.now = now;
  });
  Date.now = () => clock;
  global.setTimeout = (fn, ms, ...args) => {
    timers.push(ms);
    return timeout(fn, ms, ...args);
  };
  let calls = 0;
  global.fetch = async () => {
    calls++;
    return Response.json(pair);
  };
  await client.login("test@example.com", "test");
  await client.api("/users/me");
  clock += 16 * 60_000;
  await client.api("/daily/example/meals", "POST", {});
  assert.equal(calls, 3);
  assert.deepEqual(timers, [75000, 15000, 75000]);
});
