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
  "Nur das Essen fotografieren. Bild und Notiz gehen zur Schätzung an den externen KI-Dienst (Cloudflare Workers AI / Gemini / OpenAI). FitTrack speichert das Foto nicht. Keine Allergie- oder medizinische Bewertung.";
export const num = (v: string | number) =>
  /^\d+([.,]\d+)?$/.test(String(v)) ? Number(String(v).replace(",", ".")) : NaN;

export function changeIngredient(x: Item, k: Key, value: string): Item {
  return {
    ...x,
    [k]: value,
    ...(k === "grams" || k === "name"
      ? { low: undefined, high: undefined }
      : {}),
  };
}
export function calorieRange(items: Item[], lang: string) {
  if (!items.some((x) => x.low != null && x.high != null)) return "";
  const bound = (key: "low" | "high") =>
    Math.round(
      items.reduce(
        (total, x) => total + ((x[key] ?? num(x.grams)) * num(x.kcal)) / 100,
        0,
      ),
    ).toLocaleString(lang);
  return bound("low") + "–" + bound("high") + " kcal";
}
export function range(x: Item, lang: string) {
  if (!Number.isFinite(num(x.grams) * num(x.kcal))) return "–";
  const bounds = calorieRange([x], lang);
  return (
    num(x.grams).toLocaleString(lang) +
    " g · ≈ " +
    Math.round((num(x.grams) * num(x.kcal)) / 100).toLocaleString(lang) +
    " kcal" +
    (bounds ? " (" + bounds + ")" : "")
  );
}
export function meal(items: Item[], meal_type: string) {
  if (
    !items.length ||
    items.length > 15 ||
    items.some(
      (x) =>
        !String(x.name).trim() ||
        String(x.name).trim().length > 64 ||
        num(x.protein) + num(x.carbs) + num(x.fat) > 102 ||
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

export function summary(
  m: ReturnType<typeof meal>,
  items: Item[],
  tr: (key: string) => string,
  lang: string,
) {
  if (!m) return tr("Bitte Zutaten und Nährwerte prüfen.");
  const bounds = calorieRange(items, lang);
  return [
    "≈ " +
      m.kcal.toLocaleString(lang) +
      " kcal" +
      (bounds ? " (" + bounds + ")" : ""),
    ...(["protein", "carbs", "fat"] as const).map(
      (k) => tr(labels[k]) + " " + m[k].toLocaleString(lang),
    ),
  ].join(" · ");
}
