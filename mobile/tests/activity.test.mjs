import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

// Isolate the native module boundary while running the production sync logic.
function harness(OS, granted = true) {
  const values = new Map(),
    posts = [];
  const modules = {
    "react-native": { Platform: { OS } },
    "expo-secure-store": {
      getItemAsync: async (k) => values.get(k),
      setItemAsync: async (k, v) => values.set(k, v),
      deleteItemAsync: async (k) => values.delete(k),
    },
    "expo-task-manager": {
      defineTask() {},
      isTaskRegisteredAsync: async () => false,
    },
    "expo-background-task": { registerTaskAsync: async () => {} },
    "react-native-health-connect": {
      initialize: async () => true,
      requestPermission: async (list) => (granted ? list : []),
      aggregateRecord: async () => ({
        COUNT_TOTAL: 321,
        DISTANCE: { inMeters: 222 },
        ACTIVE_CALORIES_TOTAL: { inKilocalories: 14 },
      }),
    },
  };
  const code = ts.transpileModule(
    readFileSync(new URL("../src/activity.ts", import.meta.url), "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText;
  const activity = {};
  new Function("require", "exports", code)((name) => modules[name], activity);
  const api = {
    id: "first",
    online: true,
    async api(path, method, data) {
      if (!this.online) throw Error("offline");
      if (path === "/users/me") return { id: this.id };
      assert.equal(path, "/daily/sync/steps");
      assert.equal(method, "POST");
      posts.push(data);
      return { updated: data.length };
    },
  };
  return { activity, api, values, posts, modules };
}

for (const os of ["android"]) {
  test(
    os + " queues daily totals offline, checks account and retries once",
    async () => {
      const { activity, api, values, posts } = harness(os);
      await activity.connect(api, 75, false);
      api.online = false;
      await assert.rejects(activity.synchronize(api, 30), /offline/);
      assert.equal(
        Object.keys(JSON.parse(values.get("queue.first"))).length,
        30,
      );
      api.online = true;
      api.id = "second";
      await activity.synchronize(api);
      assert.equal(posts.length, 0);
      api.id = "first";
      await activity.synchronize(api);
      assert.equal(posts.length, 1);
      assert.equal(new Set(posts[0].map((x) => x.day)).size, 30);
      assert.equal(posts[0].length, 30);
      const [day] = posts[0];
      assert.equal(day.source, "health_connect");
      assert.deepEqual(
        [day.steps, day.distance_m, day.active_kcal],
        [321, 222, 14],
      );
      assert.ok(!values.has("queue.first"));
      await activity.disconnect();
      await activity.synchronize(api);
      assert.equal(posts.length, 1);
      assert.equal(values.size, 0);
    },
  );
  test(os + " does not upload invented zeros without access", async () => {
    const { activity, api, posts } = harness(os, false);
    await assert.rejects(activity.connect(api, 75, false), /Schrittzugriff/);

    await activity.synchronize(api);
    assert.equal(posts.length, 0);
  });
}

test("Android disconnect discards pending health data before reconnect", async () => {
  const { activity, api, values, posts } = harness("android");
  await activity.connect(api, 75, false);
  api.online = false;
  await assert.rejects(activity.synchronize(api), /offline/);
  assert.ok(values.has("queue.first"));
  await activity.disconnect();
  assert.equal(values.size, 0);
  api.online = true;
  await activity.synchronize(api);
  assert.equal(posts.length, 0);
});

test("disconnect while the queue write is pending keeps the offline buffer empty", async () => {
  const { activity, api, values, posts, modules } = harness("android");
  await activity.connect(api, 75, false);
  const store = modules["expo-secure-store"];
  const original = store.setItemAsync;
  store.setItemAsync = async (k, v) => {
    await activity.disconnect();
    await original(k, v);
  };
  await activity.synchronize(api);
  assert.equal(values.size, 0);
  assert.deepEqual(posts, []);
});
test("disconnect and reconnect to the same account cancels a stale health read", async () => {
  const { activity, api, posts, modules, values } = harness("android");
  await activity.connect(api, 75, false);
  const hc = modules["react-native-health-connect"];
  const original = hc.aggregateRecord;
  hc.aggregateRecord = async () => {
    hc.aggregateRecord = original;
    await activity.disconnect();
    await activity.connect(api, 80, false);
    return original();
  };
  await activity.synchronize(api);
  assert.equal(posts.length, 0);
  assert.ok(!values.has("queue.first"));
  await activity.synchronize(api);
  assert.equal(posts[0][0].stride_cm, 80);
});
test("revoking a pending permission request cannot reconnect the sensor", async () => {
  const { activity, api, modules } = harness("android");
  modules["react-native-health-connect"].requestPermission = async (list) => {
    await activity.disconnect();
    return list;
  };
  await activity.connect(api, 75, false);
  assert.equal(await activity.active(), null);
});
