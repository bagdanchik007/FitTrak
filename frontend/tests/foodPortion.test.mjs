import test from "node:test";
import assert from "node:assert/strict";
import { displayNutrient } from "../src/lib/foodPortion.ts";

test("200 g Hähnchenbrust", () => {
  assert.equal(displayNutrient(120, true, 200), "240 kcal");
  assert.equal(displayNutrient(23, false, 200), "46 g");
  assert.equal(displayNutrient(0, false, 200), "0 g");
  assert.equal(displayNutrient(2.6, false, 200), "5,2 g");
});
test("fehlende Angaben, ungültige Mengen und echte Nullwerte", () => {
  assert.equal(displayNutrient(null, false, 50), "k. A.");
  assert.equal(displayNutrient(0, true, 50), "0 kcal");
  for (const q of [0, -5, 10001, NaN])
    assert.equal(displayNutrient(33, true, q), "–");
});
test("Dezimalmengen und kaufmännische Rundung", () => {
  assert.equal(displayNutrient(2.6, false, 12.5), "0,33 g");
  assert.equal(displayNutrient(33, true, 50), "17 kcal");
  assert.equal(displayNutrient(0.001, false), "0,001 g");
});
