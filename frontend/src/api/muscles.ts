export type Muscle = {
  group: string;
  sets: number;
  volume: number;
  rest_days: number;
  exercises: string[];
  daily_sets?: Record<string, number>;
};
export type MuscleReport = { muscles: Muscle[]; as_of?: string };
const regions = [
  "chest",
  "back",
  "shoulders",
  "core",
  "legs",
  "biceps",
  "triceps",
];
export const explanation =
  "Die Pause zählt Kalendertage seit dem letzten Training der Hauptmuskelgruppe. Sie misst weder Erholung noch Trainingsbereitschaft.";
export function overview(report: MuscleReport, selected: string) {
  const byGroup = new Map(report.muscles.map((m) => [m.group, m]));
  const groups = Array.from(new Set([...regions, ...byGroup.keys()]));
  const latest = [...report.muscles].sort(
    (a, b) => a.rest_days - b.rest_days || b.sets - a.sets,
  )[0];
  const key = groups.includes(selected) ? selected : (latest?.group ?? "chest");
  const muscle = byGroup.get(key);
  const image = regions.includes(key)
    ? "/exercises/zone-" + key + ".png"
    : null;
  const asOf = report.as_of;
  const counts = muscle?.daily_sets;
  const dates = counts ? Object.keys(counts).sort() : [];
  const last = dates[dates.length - 1];
  const week =
    asOf && counts
      ? Array.from({ length: 7 }, (_, i) => {
          const date = new Date(asOf + "T00:00:00Z");
          date.setUTCDate(date.getUTCDate() + i - 6);
          const iso = date.toISOString().slice(0, 10);
          return {
            iso,
            label: ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"][date.getUTCDay()],
            sets: counts[iso] ?? 0,
          };
        })
      : [];
  return { groups, byGroup, key, muscle, image, last, week };
}
export function regionLabel(key: string, translate: (key: string) => string) {
  if (key === "arms") return "Arme";
  if (key === "ohne zuordnung") return "Ohne Zuordnung";
  const label = translate(key);
  return label.charAt(0).toUpperCase() + label.slice(1);
}
export function restLabel(m?: Muscle) {
  if (!m) return "Keine Sätze";
  if (!m.rest_days) return "Heute trainiert";
  return m.rest_days === 1
    ? "Gestern trainiert"
    : "Vor " + m.rest_days + " Tagen trainiert";
}
// Coordinates in the original 480 × 260 front/back illustrations.
export const zones = [154, 326].flatMap((center) => {
  const front = center === 154;
  return [
    ...(front
      ? [
          { group: "chest", x: center - 26, y: 48, w: 52, h: 37 },
          { group: "core", x: center - 26, y: 85, w: 52, h: 37 },
        ]
      : [{ group: "back", x: center - 26, y: 48, w: 52, h: 74 }]),
    { group: "legs", x: center - 34, y: 122, w: 68, h: 120 },
    ...[center - 54, center + 26].flatMap((x) => [
      { group: "shoulders", x, y: 48, w: 28, h: 31 },
      { group: front ? "biceps" : "triceps", x, y: 79, w: 28, h: 32 },
    ]),
  ];
});
export function hitRegion(x: number, y: number) {
  return zones.find(
    (r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h,
  )?.group;
}
