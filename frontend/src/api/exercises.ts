import type { Targets } from "./load";
import { apiFetch } from "./client";

export type Exercise = {
  muscles?: Targets;
  target_map?: Targets | null;
  created_by: string | null;
  description: string | null;
  guide?: {
    checks?: { issue: string; correction: string }[];
    reference?: string | null;
    steps?: string[];
    mistake: string;
    correction: string;
    level: string;
    safety: string;
    secondary: string;
    image?: string;
    author?: string;
    source?: string;
    license?: string;
  } | null;
  id: string;
  name: string;
  muscle_group?: string | null;
  equipment?: string | null;
};
export const equipment: Record<string, string> = {
  bodyweight: "Körpergewicht",
  dumbbell: "Kurzhantel",
  barbell: "Langhantel",
  cable: "Kabelzug",
  machine: "Gerät",
  band: "Widerstandsband",
};
const names: Record<string, string> = {
  ...equipment,
  chest: "Brust",
  back: "Rücken",
  core: "Rumpf",
  legs: "Beine",
  shoulders: "Schultern",
  biceps: "Bizeps",
  triceps: "Trizeps",
  "Bench Press": "Bankdrücken",
  Squat: "Kniebeuge",
  Deadlift: "Kreuzheben",
  "Overhead Press": "Schulterdrücken",
  "Barbell Row": "Langhantelrudern",
  "Pull-Up": "Klimmzug (Stange erforderlich)",
  "Dumbbell Curl": "Kurzhantelbeugen",
  "Tricep Pushdown": "Trizepsdrücken",
};
export const de = (name?: string | null) =>
  name ? (names[name] ?? name) : "Ohne Angabe";
export async function fetchExercises(): Promise<Exercise[]> {
  const all: Exercise[] = [];
  while (true) {
    const page = await apiFetch<{ items: Exercise[]; total: number }>(
      "/exercises?limit=100&skip=" + all.length,
    );
    all.push(...page.items);
    if (!page.items.length || all.length >= page.total) return all;
  }
}
export function seed() {
  return apiFetch<Exercise[]>("/exercises/seed-defaults", { method: "POST" });
}
export function alternatives(all: Exercise[], ex: Exercise, gear: string) {
  return all.filter(
    (x) =>
      x.id !== ex.id &&
      ex.muscle_group &&
      x.muscle_group === ex.muscle_group &&
      (!gear || gear === x.equipment),
  );
}
