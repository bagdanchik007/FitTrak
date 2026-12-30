export type Targets = {
  primary: string[];
  secondary: string[];
  movement?: string | null;
};
type Stats = {
  id: string;
  sessions: number;
  last: string;
  average_kg: number | null;
  highest_kg: number | null;
  equipment: string | null;
};
export type Load = {
  group: string;
  score: number;
  volume: number | null;
  sets: number;
  reps: number;
  sessions: number;
  days: number;
  span_days?: number;
  recent_sets?: number[];
  last: string | null;
  relative_intensity: number | null;
  unweighted_sets: number;
  exercises: Stats[];
};
export type Report = {
  muscles: Load[];
  unmapped_sets: number;
  period: number;
  as_of: string;
};
export const names: Record<string, string> = {
  chest: "Brust",
  anterior: "Vordere Schulter",
  rear: "Hintere Schulter",
  shoulders: "Seitliche Schulter",
  biceps: "Bizeps",
  triceps: "Trizeps",
  forearms: "Unterarme",
  traps: "Oberer Rücken",
  lats: "Latissimus",
  spine: "Rückenstrecker",
  quads: "Quadrizeps",
  hamstrings: "Beinrückseite",
  glutes: "Gesäß",
  calves: "Waden",
  hip: "Hüftbeuger",
  core: "Rumpf",
  adductors: "Adduktoren",
};
export const bands = [
  ["#16A34A", "Gering"],
  ["#EAB308", "Mittel"],
  ["#F97316", "Hoch"],
  ["#DC2626", "Sehr hoch"],
];
export const band = (score: number) =>
  bands[Math.min(3, Math.floor(score / 25))];
export function recommend<
  E extends {
    id: string;
    name: string;
    muscles?: Targets;
    equipment?: string | null;
  },
>(all: E[], load: Load, favorites: Set<string>, equipment: string) {
  const past = new Map(load.exercises.map((r) => [r.id, r]));
  const rating = (x: E) => {
    const log = past.get(x.id);
    return (
      (x.muscles?.primary.includes(load.group) ? 100 : 0) +
      (favorites.has(x.id) ? 4 : 0) +
      (log ? Math.min(log.sessions, 4) : 2)
    );
  };
  return all
    .filter(
      (x) =>
        (!equipment || x.equipment === equipment) &&
        (x.muscles?.primary.includes(load.group) ||
          x.muscles?.secondary.includes(load.group)),
    )
    .sort(
      (a, b) =>
        rating(b) - rating(a) ||
        (past.get(a.id)?.last ?? "").localeCompare(
          past.get(b.id)?.last ?? "",
        ) ||
        a.name.localeCompare(b.name),
    );
}
