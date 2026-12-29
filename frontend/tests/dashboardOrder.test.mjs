import test from "node:test";
import assert from "node:assert/strict";
import { readOrder, initial, move } from "../src/api/dashboardOrder.ts";
test("dashboard keeps each card once, restores preferences and rejects damaged settings", () => {
  const next = move(initial, 3, -1);
  assert.equal(next[2], "water");
  assert.deepEqual(readOrder(JSON.stringify(next)), next);
  assert.deepEqual(move(next, 2, 1), initial);
  assert.equal(move(initial, 0, -1), initial);
  for (const v of [
    null,
    "{",
    "[]",
    JSON.stringify([...initial, "water"]),
    JSON.stringify([...initial.slice(1), "water"]),
  ])
    assert.deepEqual(readOrder(v), initial);
});
