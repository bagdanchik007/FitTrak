import test from "node:test";
import assert from "node:assert/strict";
import plugin from "../withWindowsCmake.js";

test("Windows native path settings are applied once and preserve signing", () => {
  const input = "android {\n    defaultConfig {\n    }\n    signingConfigs {}\n}";
  const patched = plugin.configureWindowsCmake(input);
  assert.match(patched, /-DCMAKE_OBJECT_PATH_MAX=250/);
  assert.match(patched, /signingConfigs/);
  assert.equal(plugin.configureWindowsCmake(patched), patched);
  assert.throws(() => plugin.configureWindowsCmake("android {}"));
  assert.throws(() => plugin.configureWindowsCmake(input + input));
});
