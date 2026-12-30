import { test } from "node:test";
import assert from "node:assert/strict";
import {
  codes,
  translator,
  translations,
  validLanguage,
} from "../src/api/languages.ts";
import { restLabel } from "../src/api/muscles.ts";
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
      "Übungsvorschau",
      "Belastung & Erholung",
      "Erholung",
    ]) {
      assert.notEqual(t(key), key);
    }
    assert.equal(t("Custom"), "Custom");
    assert.ok(restLabel({ rest_days: 8 }, t).includes("8"));
  }
});
test("Localized prompts preserve numeric fields and leave custom entries alone", () => {
  for (const [key, row] of Object.entries(translations)) {
    for (const text of row) {
      assert.deepEqual(
        text.match(/\{\d\}/g)?.sort(),
        key.match(/\{\d\}/g)?.sort(),
        key,
      );
      assert.ok(!text.includes("▁"), key);
    }
  }
  for (const code of codes.slice(1)) {
    const t = translator(code);
    for (const source of [
      "Bitte eine ganze Zahl zwischen 1 und 10000 eingeben.",
      "Heute 123 Schritte erfasst, etwa 0,1 km. Noch 87 Schritte bis zum Ziel.",
      "Zuletzt 75 kg × 8. Erster Trainingstag. Wiederhole die Leistung als Vergleich.",
      "3 von 4 Trainings in den letzten sieben Tagen. Wochenziel erreicht.",
    ]) {
      assert.notEqual(t(source), source, code + " " + source);
      assert.deepEqual(t(source).match(/\d+/g), source.match(/\d+/g));
    }
    assert.equal(t("My personal exercise 42"), "My personal exercise 42");
    assert.equal(t("constructor"), "constructor");
    assert.equal(t(undefined), "");
  }
});
