import { test } from "node:test";
import assert from "node:assert/strict";
import { iphoneEndpoint, checkIphoneServer } from "../src/client.ts";
import config from "../app.config.js";
import { readFileSync } from "node:fs";

test("iPhone setup is internal and only accepts a clean HTTPS API", () => {
  const { iphone } = JSON.parse(
    readFileSync(new URL("../eas.json", import.meta.url)),
  ).build;
  assert.equal(iphone.distribution, "internal");
  assert.equal(iphone.developmentClient, false);
  assert.equal(iphone.ios.simulator, false);
  assert.equal(iphone.env.EXPO_PUBLIC_IPHONE_SETUP, "1");
  assert.equal(
    config({ config: { extra: { eas: { projectId: "abc" } } } }).ios
      .bundleIdentifier,
    "de.fittrak.fittrack",
  );
  for (const raw of [
    "http://test.example",
    "https://a:b@test.example",
    "https://",
    "https://test.example/?token=0",
    "https://test.example/#x",
    "https://test.example/admin",
  ])
    assert.throws(() => iphoneEndpoint(raw));
  assert.equal(
    iphoneEndpoint(" https://test.example:8443/ "),
    "https://test.example:8443/api/v1",
  );
  assert.equal(
    iphoneEndpoint("https://test.example/api/v1/"),
    "https://test.example/api/v1",
  );
});

test("setup checks readiness without credentials before using the server", async (t) => {
  const original = global.fetch;
  t.after(() => {
    global.fetch = original;
  });
  global.fetch = async (url, options) => {
    assert.equal(url, "https://test.example/api/v1/health/ready");
    assert.equal(options.credentials, "omit");
    assert.equal(options.headers, undefined);
    return Response.json({ status: "ready", database: "ok" });
  };
  assert.equal(
    await checkIphoneServer("https://test.example"),
    "https://test.example/api/v1",
  );
  for (const body of [
    { database: "ok" },
    { status: "ready", database: "down" },
  ]) {
    global.fetch = async () => Response.json(body);
    await assert.rejects(
      checkIphoneServer("https://test.example"),
      /nicht erreichbar/,
    );
  }
});
