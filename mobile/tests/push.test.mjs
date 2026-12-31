import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import { pushToken } from "../src/pushPermission.ts";

test("push requires a physical device and a configured project", async () => {
  for (const [id, device] of [
    [undefined, true],
    ["project", false],
  ]) {
    await assert.rejects(
      pushToken(id, device, true, () => assert.fail()),
      /echtes Gerät/,
    );
  }
});
test("Android creates channel before consent and never obtains tokens without permission", async () => {
  for (const [granted, canAskAgain, allow, expected] of [
    [false, false, false, ["fitness", "check"]],
    [false, true, false, ["fitness", "check", "ask"]],
    [false, true, true, ["fitness", "check", "ask", "token"]],
    [true, true, false, ["fitness", "check", "token"]],
  ]) {
    const events = [];
    const request = pushToken("project", true, true, async () => ({
      AndroidImportance: { DEFAULT: 3 },
      setNotificationChannelAsync: async (channel) => events.push(channel),
      getPermissionsAsync: async () => {
        events.push("check");
        return { granted, canAskAgain };
      },
      requestPermissionsAsync: async () => {
        events.push("ask");
        return { granted: allow };
      },
      getExpoPushTokenAsync: async ({ projectId }) => {
        assert.equal(projectId, "project");
        events.push("token");
        return { data: "mock" };
      },
    }));
    if (granted || allow) assert.equal(await request, "mock");
    else await assert.rejects(request, /Systemeinstellungen/);
    assert.deepEqual(events, expected);
  }
});

test("release advertises push only with Firebase and an EAS project", async (t) => {
  const { default: configure } = await import("../app.config.js");
  const env = process.env;
  const temp = tmpdir();
  t.after(() => {
    process.env = env;
  });
  process.env = {
    EAS_BUILD_PROFILE: "production",
    EXPO_PUBLIC_API_URL: "https://fit.example/api/v1",
  };
  const make = () => configure({ config: { extra: { retained: true } } });
  assert.equal(make().extra.pushConfigured, false);
  process.env.EXPO_PUBLIC_EAS_PROJECT_ID = "test-project";
  assert.equal(make().extra.pushConfigured, false);
  process.env.GOOGLE_SERVICES_JSON = "private-file.json";
  assert.throws(make, /EAS-Projekt-ID/);
  const dir = mkdtempSync(join(temp, "fittrack-fcm-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "google-services.json");
  process.env.GOOGLE_SERVICES_JSON = file;
  process.env.EXPO_PUBLIC_EAS_PROJECT_ID =
    "00000000-1111-2222-3333-444444444444";
  assert.throws(make, /nicht lesbar/);
  writeFileSync(file, JSON.stringify({ type: "service_account" }));
  assert.throws(make, /Dienstkontoschlüssel/);
  const data = {
    project_info: { project_number: "123", project_id: "example" },
    client: [
      {
        client_info: {
          android_client_info: { package_name: "wrong" },
          mobilesdk_app_id: "1:123:android:abc",
        },
        api_key: [{ current_key: "fixture" }],
      },
    ],
  };
  writeFileSync(file, JSON.stringify(data));
  assert.throws(make, /Android-Konfiguration/);
  data.client[0].client_info.android_client_info.package_name =
    "de.fittrak.fittrack";
  writeFileSync(file, JSON.stringify(data));
  assert.equal(make().extra.pushConfigured, true);
  assert.equal(make().extra.retained, true);
  assert.equal(make().android.googleServicesFile, file);
  delete process.env.EXPO_PUBLIC_EAS_PROJECT_ID;
  assert.throws(make, /EAS-Projekt-ID/);
});
