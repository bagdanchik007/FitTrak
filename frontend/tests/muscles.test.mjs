import test from "node:test";
import assert from "node:assert/strict";
import { recovery } from "../src/api/muscles.ts";
const data = {
  sets: 4,
  days: 2,
  last: "2025-12-31",
  recent_sets: [0, 1, 0, 0, 3, 0, 0],
};
const info = (m, period = 30) =>
  recovery(m, "2026-01-02", period, "de", (s) => s);
test("Recovery and frequency use the selected muscle across calendar years", () => {
  const r = info(data);
  assert.equal(r.rest, "Vor 2 Tagen trainiert");
  assert.equal(r.count, "2 / 30");
  assert.equal(r.weekly, "0,47");
  assert.deepEqual(
    r.week.map((d) => d.sets),
    data.recent_sets,
  );
  assert.equal(info({ ...data, last: "2026-01-02" }).rest, "Heute trainiert");
  assert.equal(info({ ...data, last: "2026-01-01" }).rest, "Gestern trainiert");
});
test("All-time reports use observed days and never infer recovery from absent dates", () => {
  assert.equal(info({ ...data, span_days: 14 }, 0).weekly, "1");
  assert.equal(info({ ...data, span_days: 2 }, 0).weekly, "—");
  for (const last of [null, "2026-01-04"])
    assert.match(info({ ...data, last }).rest, /fehlen/);
  assert.deepEqual(info({ days: 0, sets: 0 }).week, []);
});
