export type Water = {
  day: string;
  total_ml: number;
  goal_ml: number | null;
  reminder_hour: number | null;
  week: Record<string, number>;
  entries: { id: string; ml: number; created_at: string }[];
};
export const portions = [250, 500, 750];
export const waterPath = (day: string) => "/daily/" + day + "/water";
export const settingsPath = "/daily/water/settings";
export const ml = (value: number) => value.toLocaleString("de-DE") + " ml";
export const reminderText =
  "Trinkerinnerung · Möchtest du dein Wasserprotokoll ergänzen?";
export const scheduleHint =
  "Hinweis im Dashboard ab dieser Ortszeit. Ohne Ziel erscheint er bis zum ersten Eintrag. Leere Felder deaktivieren die jeweilige Einstellung.";
export function field(text: string, max: number, min = 1) {
  const n = Number(text);
  if (!/^\d+$/.test(text.trim()) || !Number.isInteger(n) || n < min || n > max)
    throw Error(
      "Bitte eine ganze Zahl zwischen " + min + " und " + max + " eingeben.",
    );
  return n;
}
export function preferences(goal: string, hour: string) {
  return {
    goal_ml: goal.trim() ? field(goal, 10000) : null,
    reminder_hour: hour.trim() ? field(hour, 23, 0) : null,
  };
}
export function shift(day: string, steps: number) {
  const d = new Date(day + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + steps);
  return d.toISOString().slice(0, 10);
}
export function waterStats(data: Water, today: string, hour: number) {
  const { total_ml: total, goal_ml: goal, reminder_hour: from } = data;
  const week = Object.entries(data.week).sort(([a], [b]) => a.localeCompare(b));
  const sum = week.reduce((n, [, v]) => n + v, 0);
  const peak = Math.max(1, ...week.map(([, v]) => v));
  const remaining = goal === null ? null : Math.max(0, goal - total);
  const reminder =
    data.day === today &&
    from !== null &&
    hour >= from &&
    (remaining === null ? total === 0 : remaining > 0);
  return {
    reminder,
    week,
    peak,
    sum,
    progress: goal ? Math.min(1, total / goal) : 0,
    label:
      remaining === null
        ? "Noch kein Tagesziel"
        : remaining === 0
          ? "Tagesziel erreicht"
          : "Noch " + ml(remaining),
    summary:
      ml(sum) + " in 7 Tagen · Ø " + ml(Math.round(sum / 7)) + " pro Tag",
  };
}
export const clockTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("de-DE", {
    hour: "2-digit",
    minute: "2-digit",
  });
