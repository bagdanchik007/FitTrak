import { test } from "node:test";
import assert from "node:assert/strict";
import {
  meal,
  empty,
  changeIngredient,
  calorieRange,
} from "../src/api/photo.ts";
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

test("edited portions override uncertain weights and prevent stale ranges", () => {
  const rice = {
    name: "Reis",
    grams: 150,
    low: 100,
    high: 200,
    kcal: 130,
    protein: 3,
    carbs: 28,
    fat: 0,
  };
  const corrected = changeIngredient(rice, "grams", "50");
  assert.equal(calorieRange([rice, corrected], "de"), "195–325 kcal");
  assert.equal(calorieRange([corrected], "de"), "");
  assert.equal(meal([rice, corrected], "Snack").kcal, 260);
  assert.equal(meal([{ ...rice, fat: 99 }], "Snack"), null);
});
