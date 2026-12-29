import { test } from "node:test";
import assert from "node:assert/strict";
import {
  codes,
  translator,
  translations,
  validLanguage,
} from "../src/api/languages.ts";
import { frequency, restLabel } from "../src/api/muscles.ts";
import { features, intro } from "../src/welcome/content.ts";

test("Seven languages with complete rows and safe fallback", () => {
  assert.equal(codes.length, 7);
  assert.equal(validLanguage("xx"), "de");
  for (const row of Object.values(translations)) {
    assert.equal(row.length, 6);
    assert.ok(row.every((s) => s.trim().length));
  }
  for (const code of codes.slice(1)) {
    const t = translator(code);
    for (const key of [
      intro,
      ...features.flat(),
      "Sprache",
      "Trainingshäufigkeit",
    ]) {
      assert.notEqual(t(key), key);
    }
    assert.equal(t("Custom"), "Custom");
    assert.ok(restLabel({ rest_days: 8 }, t).includes("8"));
  }
});
test("Count training dates once across the year boundary and ignore zero or future sets", () => {
  const muscle = {
    daily_sets: {
      "2025-12-25": 8,
      "2025-12-26": 6,
      "2026-01-01": 2,
      "2025-12-31": 0,
      "2026-01-02": 1,
    },
  };
  assert.deepEqual(frequency(muscle, "2026-01-01", 7), {
    active: 2,
    weekly: 2,
  });
  for (const days of [30, 90, 365])
    assert.equal(frequency(muscle, "2026-01-01", days).weekly, 21 / days);
  assert.equal(frequency({}, "2026-01-01", 7), null);
  assert.equal(frequency(muscle, undefined, 7), null);
  assert.equal(frequency(undefined, "2026-01-01", 7).active, 0);
});
