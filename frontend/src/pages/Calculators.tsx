import { useLanguage } from "../components/Language";
import { FormEvent, useEffect, useState } from "react";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { apiFetch } from "../api/client";
import type { Report } from "./Daily";
import { toInputDate } from "../lib/dates";
import { useNavigate, useLocation } from "react-router-dom";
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
  const { t: tr } = useLanguage();

  useDocumentTitle(tr("Rechner"));
  const exercise = useLocation().state?.exercise;
  const [loading, wait] = useState(true);
  const [source, describe] = useState("");
  const [pending, busy] = useState(false);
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
  const [steps, setSteps] = useState(0);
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
    let active = true;
    Promise.all([
      listCalcActivities(),
      apiFetch<Report>("/daily/" + toInputDate()),
      exercise
        ? apiFetch<{ activity: string }>(
            "/health-calc/exercise-activity?" + new URLSearchParams(exercise),
          )
        : null,
    ])
      .then(([a, d, h]) => {
        if (!active) return;
        setActivities(a.activities);
        if (h && a.activities.includes(h.activity)) setActivity(h.activity);
        if (d.profile) {
          setWeight(d.profile.weight);
          setHeight(d.profile.height);
        }
        if (d.log) setSteps(d.log.steps);
        describe(
          (d.profile
            ? "Gewicht und Größe aus deinen Tageszielen."
            : "Gewicht und Größe sind Beispielwerte.") +
            (d.log
              ? " Schritte aus dem heutigen Eintrag."
              : " Heute sind keine Schritte eingetragen."),
        );
      })
      .catch(() => {
        if (active)
          setError("Vorgaben nicht verfügbar. Bitte prüfe die Beispielwerte.");
      })
      .finally(() => {
        if (active) wait(false);
      });
    return () => {
      active = false;
    };
  }, [navigate, exercise]);
  async function onCalories(e: FormEvent) {
    e.preventDefault();
    setError(null);
    busy(true);
    try {
      const r = await calcCalories(weight, duration, activity);
      setKcal(r.kcal);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Berechnung fehlgeschlagen",
      );
    } finally {
      busy(false);
    }
  }

  async function onSteps(e: FormEvent) {
    e.preventDefault();
    setError(null);
    busy(true);
    try {
      const r = await calcSteps({
        steps,
        height_cm: height,
        weight_kg: weight,
      });
      setStepResult(r);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Berechnung fehlgeschlagen",
      );
    } finally {
      busy(false);
    }
  }

  if (loading) return <p role="status">{tr("Rechner wird geladen …")}</p>;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">
        {tr("Kalorien- und Schrittrechner")}
      </h1>
      <p className="text-sm text-slate-400">
        {tr("Schätzungen zur Orientierung. Eingaben werden nicht gespeichert.")}{" "}
        {source}{" "}
        {tr(
          "Die Strecke im Rechner wird aus der Größe geschätzt. Im Schritttagebuch gilt deine Schrittlänge.",
        )}
      </p>
      {error && (
        <ErrorBanner message={tr(error)} onDismiss={() => setError(null)} />
      )}

      <form
        onSubmit={onCalories}
        className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/50 p-4"
      >
        <h2 className="text-sm font-medium text-slate-300">
          {tr("Kalorienverbrauch beim Training")}
        </h2>
        <label className="block text-sm text-slate-400">
          {tr("Gewicht (kg)")}
          <input
            type="number"
            required
            step="0.01"
            min={30}
            max={250}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
            value={weight}
            onChange={(e) => setWeight(Number(e.target.value))}
          />
        </label>
        <label className="block text-sm text-slate-400">
          {tr("Dauer (Minuten)")}
          <input
            type="number"
            required
            min={1}
            max={600}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
          />
        </label>
        <label className="block text-sm text-slate-400">
          {tr("Aktivität")}
          <select
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
            value={activity}
            onChange={(e) => setActivity(e.target.value)}
          >
            {activities.map((a) => (
              <option key={a} value={a}>
                {tr(sport[a] ?? a)}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium hover:bg-brand-700"
        >
          {tr("Kalorien schätzen")}
        </button>
        {kcal != null && (
          <div className="pt-2">
            <StatCard
              label={tr("Geschätzter Verbrauch")}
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
        <h2 className="text-sm font-medium text-slate-300">{tr("Schritte")}</h2>
        <label className="block text-sm text-slate-400">
          {tr("Schritte")}
          <input
            type="number"
            required
            min={0}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
            value={steps}
            onChange={(e) => setSteps(Number(e.target.value))}
          />
        </label>
        <label className="block text-sm text-slate-400">
          {tr("Größe (cm)")}
          <input
            type="number"
            required
            step="0.1"
            min={100}
            max={230}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
            value={height}
            onChange={(e) => setHeight(Number(e.target.value))}
          />
        </label>
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium hover:bg-brand-700"
        >
          {tr("Strecke und Verbrauch schätzen")}
        </button>
        {stepResult && (
          <div className="grid gap-3 sm:grid-cols-3 pt-2">
            <StatCard label={tr("Schritte")} value={stepResult.steps} />
            <StatCard
              label={tr("Strecke (geschätzt)")}
              value={stepResult.distance_km.toLocaleString("de-DE") + " km"}
            />
            <StatCard
              label={tr("kcal (geschätzt)")}
              value={stepResult.kcal_estimate}
            />
          </div>
        )}
      </form>
    </div>
  );
}
