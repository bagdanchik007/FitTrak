import { FormEvent, useEffect, useState } from "react";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { useNavigate } from "react-router-dom";
import { calcCalories, calcSteps, listCalcActivities } from "../api/healthCalc";
import { isAuthenticated } from "../lib/auth";
import { ErrorBanner } from "../components/ErrorBanner";
import { StatCard } from "../components/StatCard";

const sport: Record<string, string> = {
  general: "Allgemein",
  strength: "Krafttraining",
  walking: "Gehen",
  jogging: "Joggen",
  running: "Laufen",
  cycling: "Radfahren",
  hiit: "Intervalltraining",
  yoga: "Yoga",
  rowing: "Rudern",
  swimming: "Schwimmen",
};

export function Calculators() {
  useDocumentTitle("Rechner");
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [activities, setActivities] = useState<string[]>([
    "general",
    "strength",
    "walking",
  ]);
  const [weight, setWeight] = useState(75);
  const [duration, setDuration] = useState(45);
  const [activity, setActivity] = useState("strength");
  const [kcal, setKcal] = useState<number | null>(null);
  const [steps, setSteps] = useState(8000);
  const [height, setHeight] = useState(175);
  const [stepResult, setStepResult] = useState<{
    steps: number;
    distance_km: number;
    kcal_estimate: number;
  } | null>(null);

  useEffect(() => {
    if (!isAuthenticated()) {
      navigate("/login");
      return;
    }
    listCalcActivities()
      .then((r) =>
        setActivities(r.activities?.length ? r.activities : activities),
      )
      .catch(() => undefined);
  }, [navigate]);

  async function onCalories(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const r = await calcCalories(weight, duration, activity);
      setKcal(r.kcal);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Calorie calc failed");
    }
  }

  async function onSteps(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const r = await calcSteps({
        steps,
        height_cm: height,
        weight_kg: weight,
      });
      setStepResult(r);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Steps calc failed");
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Kalorien- und Schrittrechner</h1>
      <p className="text-sm text-slate-400">
        Schätzungen zur Orientierung. Eingaben werden nicht gespeichert.
      </p>
      {error && (
        <ErrorBanner message={error} onDismiss={() => setError(null)} />
      )}

      <form
        onSubmit={onCalories}
        className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/50 p-4"
      >
        <h2 className="text-sm font-medium text-slate-300">
          Kalorienverbrauch beim Training
        </h2>
        <label className="block text-sm text-slate-400">
          Gewicht (kg)
          <input
            type="number"
            min={30}
            max={250}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
            value={weight}
            onChange={(e) => setWeight(Number(e.target.value))}
          />
        </label>
        <label className="block text-sm text-slate-400">
          Dauer (Minuten)
          <input
            type="number"
            min={1}
            max={600}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
          />
        </label>
        <label className="block text-sm text-slate-400">
          Aktivität
          <select
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
            value={activity}
            onChange={(e) => setActivity(e.target.value)}
          >
            {activities.map((a) => (
              <option key={a} value={a}>
                {sport[a] ?? a}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium hover:bg-brand-700"
        >
          Kalorien schätzen
        </button>
        {kcal != null && (
          <div className="pt-2">
            <StatCard
              label="Geschätzter Verbrauch"
              value={`${kcal} kcal`}
              hint={sport[activity]}
            />
          </div>
        )}
      </form>

      <form
        onSubmit={onSteps}
        className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/50 p-4"
      >
        <h2 className="text-sm font-medium text-slate-300">Schritte</h2>
        <label className="block text-sm text-slate-400">
          Schritte
          <input
            type="number"
            min={0}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
            value={steps}
            onChange={(e) => setSteps(Number(e.target.value))}
          />
        </label>
        <label className="block text-sm text-slate-400">
          Größe (cm)
          <input
            type="number"
            min={100}
            max={230}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
            value={height}
            onChange={(e) => setHeight(Number(e.target.value))}
          />
        </label>
        <button
          type="submit"
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium hover:bg-brand-700"
        >
          Strecke und Verbrauch schätzen
        </button>
        {stepResult && (
          <div className="grid gap-3 sm:grid-cols-3 pt-2">
            <StatCard label="Schritte" value={stepResult.steps} />
            <StatCard
              label="Strecke (geschätzt)"
              value={`${stepResult.distance_km} km`}
            />
            <StatCard
              label="kcal (geschätzt)"
              value={stepResult.kcal_estimate}
            />
          </div>
        )}
      </form>
    </div>
  );
}
