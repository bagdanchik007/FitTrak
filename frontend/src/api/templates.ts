import { apiFetch } from "./client";

export type Template = {
  id: string;
  name: string;
  description?: string;
  items: {
    exercise_id: string;
    target_reps: number | null;
    target_sets: number;
    sort_order: number;
  }[];
  title?: string;
  [key: string]: unknown;
};

export function fetchTemplates(): Promise<Template[]> {
  return apiFetch<Template[]>("/templates?limit=30");
}
