import { test } from "node:test";
import assert from "node:assert/strict";
import { meal, empty } from "../src/api/photo.ts";
test("portion changes use per-100 g macros and reject incomplete items", () => {
  const item = {
    name: "Reis",
    grams: "150,5",
    kcal: 130,
    protein: 3,
    carbs: 28,
    fat: 0,
  };
  const total = meal([item, { ...item, grams: 49.5 }], "Snack");
  assert.equal(total.kcal, 260);
  assert.equal(total.protein, 6);
  assert.equal(total.carbs, 56);
  assert.equal(total.fat, 0);
  assert.equal(total.meal_type, "Snack");
  for (const bad of [empty(), { ...item, kcal: "" }, { ...item, grams: -5 }])
    assert.equal(meal([bad], "Snack"), null);
});
