import test from "node:test";
import assert from "node:assert/strict";
import { shift, preferences, waterStats, field } from "../src/api/water.ts";
test("Wasserziel, Tageswechsel und Erinnerungszeit", () => {
  const today = "2026-01-01";
  assert.equal(shift(today, -1), "2025-12-31");
  assert.equal(shift("2024-03-01", -1), "2024-02-29");
  const d = {
    day: today,
    goal_ml: 1000,
    reminder_hour: 8,
    total_ml: 500,
    week: { "2025-12-31": 200, [today]: 500 },
  };
  assert.equal(waterStats(d, today, 7).reminder, false);
  const stats = waterStats(d, today, 8);
  assert.equal(stats.reminder, true);
  assert.equal(stats.sum, 700);
  assert.equal(stats.progress, 0.5);
  assert.equal(waterStats(d, "2026-01-02", 10).reminder, false);
  const over = waterStats({ ...d, total_ml: 1250 }, today, 10);
  assert.equal(over.progress, 1);
  assert.equal(over.reminder, false);
  assert.equal(waterStats({ ...d, goal_ml: null }, today, 10).reminder, false);
  assert.equal(
    waterStats({ ...d, goal_ml: null, total_ml: 0 }, today, 10).reminder,
    true,
  );
});
test("Optionale Ziele und ganze Milliliter", () => {
  assert.deepEqual(preferences("", "0"), { goal_ml: null, reminder_hour: 0 });
  assert.deepEqual(preferences("1750", ""), {
    goal_ml: 1750,
    reminder_hour: null,
  });
  for (const v of ["", "-2", "250.5", "5001", "1e3"])
    assert.throws(() => field(v, 5000));
  assert.throws(() => preferences("300", "24"));
});
