export const labels = {
  activity: "Aktivität",
  metrics: "Kennzahlen",
  actions: "Schnellaktionen",
  water: "Wasser",
};
export type Section = keyof typeof labels;
export const initial = Object.keys(labels) as Section[];
export function readOrder(value: string | null) {
  try {
    const parsed: unknown = JSON.parse(value ?? "null");
    if (
      Array.isArray(parsed) &&
      parsed.length === initial.length &&
      initial.every((id) => parsed.includes(id))
    )
      return parsed as Section[];
  } catch {
    /* Unlesbare Einstellungen werden beim nächsten Speichern ersetzt. */
  }
  return initial;
}
export function move(order: Section[], i: number, delta: 1 | -1) {
  const j = i + delta;
  if (!order[i] || !order[j]) return order;
  const next = [...order];
  next[j] = order[i];
  next[i] = order[j];
  return next;
}
