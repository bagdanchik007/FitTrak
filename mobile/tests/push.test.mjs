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
