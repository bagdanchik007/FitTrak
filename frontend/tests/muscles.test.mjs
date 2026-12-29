import test from "node:test";
import assert from "node:assert/strict";
import { overview, hitRegion, restLabel } from "../src/api/muscles.ts";

test("Vorder- und Rückseite wählen die passende Muskelregion", () => {
  for (const [x, y, key] of [
    [154, 68, "chest"],
    [326, 87, "back"],
    [117, 90, "biceps"],
    [366, 90, "triceps"],
    [188, 65, "shoulders"],
    [154, 105, "core"],
    [340, 181, "legs"],
    [240, 80, undefined],
    [160, 24, undefined],
  ])
    assert.equal(hitRegion(x, y), key);
});
test("Kalendertage über Jahreswechsel und Lücken ohne erfundene Erholung", () => {
  const report = {
    as_of: "2026-01-02",
    muscles: [
      {
        group: "waden",
        rest_days: 2,
        sets: 2,
        daily_sets: { "2025-12-31": 2 },
      },
      { group: "back", rest_days: 0, sets: 5, daily_sets: { "2026-01-02": 5 } },
    ],
  };
  assert.equal(overview(report, "").key, "back");
  const extra = overview(report, "waden");
  assert.equal(extra.image, null);
  assert.equal(extra.last, "2025-12-31");
  assert.deepEqual(
    extra.week.map((d) => d.sets),
    [0, 0, 0, 0, 2, 0, 0],
  );
  assert.equal(restLabel(extra.muscle), "Vor 2 Tagen trainiert");
  assert.equal(restLabel(overview(report, "legs").muscle), "Keine Sätze");
  assert.deepEqual(overview({ muscles: [] }, "").week, []);
  assert.equal(restLabel({ rest_days: 1 }), "Gestern trainiert");
});
