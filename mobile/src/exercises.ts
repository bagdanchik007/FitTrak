import type { Client } from "./client";
import type { Targets } from "../../frontend/src/api/load";
export type Exercise = {
  muscles?: Targets;
  created_by: string | null;
  id: string;
  name: string;
  equipment: string;
  muscle_group: string;
  description: string;
  guide?: {
    checks?: { issue: string; correction: string }[];
    steps?: string[];
    mistake: string;
    correction: string;
    level: string;
    safety: string;
    secondary: string;
    image?: string;
    license?: string;
    source?: string;
    author?: string;
  };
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
  legs: "Beine",
  core: "Rumpf",
  shoulders: "Schultern",
  biceps: "Bizeps",
  triceps: "Trizeps",
  "Bench Press": "Bankdrücken",
  Squat: "Kniebeuge",
  Deadlift: "Kreuzheben",
  "Barbell Row": "Langhantelrudern",
  "Overhead Press": "Schulterdrücken",
  "Pull-Up": "Klimmzug",
  "Dumbbell Curl": "Kurzhantelbeugen",
  "Tricep Pushdown": "Trizepsdrücken",
};
export const de = (n?: string) => (n ? (names[n] ?? n) : "Ohne Angabe");
export async function catalog(c: Client) {
  const list: Exercise[] = [];
  for (;;) {
    const page = await c.api<{ items: Exercise[]; total: number }>(
      "/exercises?limit=100&skip=" + list.length,
    );
    list.push(...page.items);
    if (!page.items.length || list.length >= page.total) return list;
  }
}
