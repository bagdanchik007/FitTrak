import { apiFetch } from "./client";

export type WorkoutSuggestion = {
  focus: string;
  experience: string;
  exercises: {
    name: string;
    sets: number;
    reps: string;
    rest_seconds: number;
  }[];
  notes: string;
  engine: string;
};

export function suggestWorkout(body: {
  recent_focuses?: string[];
  experience?: string;
  focus?: string;
}): Promise<WorkoutSuggestion> {
  return apiFetch("/ai/suggest-workout", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function askCoach(
  message: string,
  external = false,
): Promise<{ reply: string; engine: string }> {
  return apiFetch("/ai/coach", {
    method: "POST",
    body: JSON.stringify({ message, external }),
  });
}

export type Insights = {
  training: string;
  steps: string;
  nutrition: string;
  recovery: string;
  external_available: boolean;
  wearable: { provider: string | null; connected: boolean };
};
export const fetchInsights = () => apiFetch<Insights>("/ai/insights");
export const terms: Record<string, string> = {
  push: "Drückübungen",
  pull: "Zugübungen",
  legs: "Beine",
  upper: "Oberkörper",
  lower: "Unterkörper",
  full_body: "Ganzkörper",
  "Incline DB Press": "Schrägbankdrücken mit Kurzhanteln",
  "Triceps Pushdown": "Trizepsdrücken",
  "Lateral Raise": "Seitheben",
  "Lat Pulldown": "Latziehen",
  "Face Pull": "Seilzug zum Gesicht",
  "Barbell Curl": "Langhantelbeugen",
  "Back Squat": "Kniebeuge mit Langhantel",
  "Romanian Deadlift": "Rumänisches Kreuzheben",
  "Leg Press": "Beinpresse",
  "Walking Lunge": "Gehende Ausfallschritte",
  "Calf Raise": "Wadenheben",
  Plank: "Unterarmstütz",
};
