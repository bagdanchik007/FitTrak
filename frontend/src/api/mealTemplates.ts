export const root = "/meal-templates";
type Portion = {
  name: string;
  kcal: number;
  quantity: number | null;
  quantity_unit: string | null;
  meal_type: string | null;
};
export type Entry = Portion & { id: string };
export type Template = {
  id: string;
  name: string;
  favorite: boolean;
  items: Portion[];
  totals: { kcal: number; protein: number; carbs: number; fat: number };
};
export const portion = (m: Portion, tr = (value: string) => value) =>
  [
    tr(m.meal_type ?? ""),
    m.name,
    m.quantity &&
      m.quantity_unit &&
      m.quantity.toLocaleString("de-DE") + " " + m.quantity_unit,
    m.kcal + " kcal",
  ]
    .filter(Boolean)
    .join(" · ");
export const summary = (m: Template, tr = (value: string) => value) =>
  [
    m.totals.kcal + " kcal",
    ...(["protein", "carbs", "fat"] as const).map(
      (k, i) =>
        m.totals[k].toLocaleString("de-DE") +
        " g " +
        tr(["Eiweiß", "KH", "Fett"][i]),
    ),
  ].join(" · ");
export const search = (rows: Template[], q: string) =>
  rows.filter((m) =>
    [m.name, ...m.items.map((item) => item.name)].some((n) =>
      n.toLowerCase().includes(q.trim().toLowerCase()),
    ),
  );
export const toggle = (ids: string[], id: string) =>
  ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id];
export const applyLabel = (day: string) =>
  "Am " + day.split("-").reverse().join(".") + " eintragen";
