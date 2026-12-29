export const nutrients = ["kcal", "protein", "carbs", "fat"] as const;
export const fields = ["name", "grams", ...nutrients] as const;
export const labels = {
  name: "Zutat",
  grams: "Portion (g)",
  kcal: "kcal",
  protein: "Eiweiß (g)",
  carbs: "Kohlenhydrate (g)",
  fat: "Fett (g)",
};
type Key = (typeof fields)[number];
export type Item = Record<Key, string | number> & {
  low?: number;
  high?: number;
};
export type Estimate = {
  submission_id: string;
  items: Item[];
  questions: string[];
};
export const empty = (): Item => ({
  name: "",
  grams: "",
  kcal: "",
  protein: "",
  carbs: "",
  fat: "",
});
export const privacy =
  "Nur das Essen fotografieren. Bild und Notiz gehen zur Schätzung an den externen KI-Dienst (Gemini oder OpenAI). FitTrack speichert das Foto nicht. Keine Allergie- oder medizinische Bewertung.";
export const num = (v: string | number) =>
  /^\d+([.,]\d+)?$/.test(String(v)) ? Number(String(v).replace(",", ".")) : NaN;
export function range(x: Item) {
  return x.low != null && x.high != null && Number.isFinite(num(x.kcal))
    ? "KI-Portion " +
        x.low +
        "–" +
        x.high +
        " g · ca. " +
        Math.round((x.low * num(x.kcal)) / 100) +
        "–" +
        Math.round((x.high * num(x.kcal)) / 100) +
        " kcal bei aktueller Dichte"
    : "Eigene Angabe";
}
export function meal(items: Item[], meal_type: string) {
  if (
    !items.length ||
    items.some(
      (x) =>
        !String(x.name).trim() ||
        !(num(x.grams) > 0 && num(x.grams) <= 5000) ||
        nutrients.some(
          (k) => !(num(x[k]) >= 0 && num(x[k]) <= (k === "kcal" ? 950 : 100)),
        ),
    )
  )
    return null;
  const totals = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  for (const k of nutrients)
    totals[k] = Number(
      items
        .reduce((sum, x) => sum + (num(x.grams) * num(x[k])) / 100, 0)
        .toFixed(k === "kcal" ? 0 : 1),
    );
  if (
    totals.kcal > 20000 ||
    totals.protein > 1000 ||
    totals.fat > 1000 ||
    totals.carbs > 2000
  )
    return null;
  return {
    name: (
      "Foto · geschätzt · " +
      items.map((x) => x.name + " " + x.grams + " g").join(", ")
    ).slice(0, 120),
    meal_type,
    ...totals,
  };
}
export function summary(m: ReturnType<typeof meal>) {
  return m
    ? "≈ " +
        m.kcal +
        " kcal · " +
        m.protein +
        " g Eiweiß · " +
        m.carbs +
        " g KH · " +
        m.fat +
        " g Fett"
    : "Bitte Zutaten und Nährwerte prüfen.";
}
