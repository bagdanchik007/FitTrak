import { useLocation } from "react-router-dom";
import type { Template } from "../api/templates";
import { fetchExercises, type Exercise, de, seed } from "../api/exercises";
import { FormEvent, useEffect, useState } from "react";
import { EmptyState } from "../components/EmptyState";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { useNavigate } from "react-router-dom";
import { createWorkout, fetchWorkouts } from "../api/workouts";
import { isAuthenticated } from "../lib/auth";
import { ErrorBanner } from "../components/ErrorBanner";
import { downloadWorkoutsCsv } from "../api/exportWorkouts";
import { toInputDate } from "../lib/dates";
import { formatKg, formatMinutes } from "../lib/format";
import type { Workout } from "../types/api";

export function Workouts() {
// titled
  useDocumentTitle("Trainings");
  const navigate = useNavigate();
  const [items, setItems] = useState<Workout[]>([]);
  const [error, setError] = useState<string | null>(null);
  const plan = useLocation().state?.plan as Template | undefined;
  const [title, setTitle] = useState(plan?.name ?? "");
  const [catalog, update] = useState<Exercise[]>([]);
  const [sets, edit] = useState(() =>
    [...(plan?.items ?? [])]
      .sort((a, b) => a.sort_order - b.sort_order)
      .flatMap((x) =>
        Array.from({ length: x.target_sets }, () => ({
          id: x.exercise_id,
          reps: String(x.target_reps ?? ""),
          kg: "",
        })),
      ),
  );
  function change(index: number, patch: Partial<(typeof sets)[number]>) {
    edit(sets.map((x, i) => (i === index ? { ...x, ...patch } : x)));
  }
  const [performedAt, setPerformedAt] = useState(toInputDate());
  const [duration, setDuration] = useState("45");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [exporting, setExporting] = useState(false);

  function load() {
    fetchWorkouts()
      .then(setItems)
      .catch((e) =>
        setError(e instanceof Error ? e.message : "Laden fehlgeschlagen"),
      );
  }

  useEffect(() => {
    if (!isAuthenticated()) {
      navigate("/login");
      return;
    }
    fetchExercises()
      .then(update)
      .catch(() => setError("Übungen nicht verfügbar."));
    load();
  }, [navigate]);

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const mins = duration ? Number(duration) : null;
      await createWorkout({
        title: title.trim(),
        sets: sets.map((x, i) => ({
          set_number: i + 1,
          exercise_id: x.id,
          reps: Number(x.reps),
          weight_kg: x.kg === "" ? null : Number(x.kg),
        })),
        performed_at: performedAt,
        duration_minutes: mins && !Number.isNaN(mins) ? mins : null,
        notes: notes.trim() || null,
      });
      edit([]);
      setTitle("");
      if (plan) navigate("/workouts", { replace: true, state: null });
      setNotes("");
      setPerformedAt(toInputDate());
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Speichern fehlgeschlagen");
    } finally {
      setSaving(false);
    }
  }

  const visible = items.filter(
    (w) =>
      !searchQuery.trim() ||
      w.title.toLowerCase().includes(searchQuery.trim().toLowerCase()),
  );

  async function onExport() {
    setError(null);
    setExporting(true);
    try {
      await downloadWorkoutsCsv();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export fehlgeschlagen");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Trainings</h1>
        <button
          type="button"
          onClick={onExport}
          disabled={exporting}
          className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-200 hover:bg-slate-800 disabled:opacity-50"
        >
          {exporting ? "Export läuft …" : "CSV exportieren"}
        </button>
      </div>
      {error && (
        <ErrorBanner message={error} onDismiss={() => setError(null)} />
      )}

      <form
        onSubmit={onCreate}
        className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/50 p-4"
      >
        <h2 className="text-sm font-medium text-slate-300">
          Training erfassen
        </h2>
        <input
          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          placeholder="Titel, z. B. Beintraining"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          maxLength={150}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-xs text-slate-500">
            Datum
            <input
              type="date"
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
              value={performedAt}
              onChange={(e) => setPerformedAt(e.target.value)}
              required
            />
          </label>
          <label className="block text-xs text-slate-500">
            Dauer (Minuten)
            <input
              type="number"
              min={0}
              max={600}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
            />
          </label>
        </div>
        <fieldset className="space-y-3">
          <legend className="font-semibold">Absolvierte Sätze</legend>
          <p className="muted">
            Übernimm nur ausgeführte Sätze und passe Wiederholungen und
            Zusatzgewicht an.
          </p>
          {sets.map((x, i) => (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6" key={i}>
              <label className="col-span-3 muted">
                Satz {i + 1} · Übung
                <select
                  className="field"
                  required
                  value={x.id}
                  onChange={(e) => change(i, { id: e.target.value })}
                >
                  <option value="">Bitte wählen</option>
                  {catalog.map((c) => (
                    <option key={c.id} value={c.id}>
                      {de(c.name)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="muted">
                Wdh.
                <input
                  className="field"
                  type="number"
                  required
                  min={1}
                  value={x.reps}
                  onChange={(e) => change(i, { reps: e.target.value })}
                />
              </label>
              <label className="muted">
                kg
                <input
                  className="field"
                  type="number"
                  min={0}
                  step="0.01"
                  value={x.kg}
                  onChange={(e) => change(i, { kg: e.target.value })}
                />
              </label>
              <button
                type="button"
                className="text-sm text-rose-300"
                onClick={() => edit(sets.filter((_, j) => j !== i))}
              >
                Entfernen
              </button>
            </div>
          ))}
          {catalog.length ? (
            <button
              type="button"
              className="text-emerald-400"
              disabled={sets.length >= 100}
              onClick={() =>
                edit([
                  ...sets,
                  sets[sets.length - 1] ?? { id: "", reps: "", kg: "" },
                ])
              }
            >
              + Satz hinzufügen
            </button>
          ) : (
            <button
              type="button"
              className="text-emerald-400"
              onClick={() =>
                seed()
                  .then(fetchExercises)
                  .then(update)
                  .catch(() =>
                    setError("Übungen konnten nicht geladen werden."),
                  )
              }
            >
              Standardübungen ergänzen
            </button>
          )}
        </fieldset>
        <textarea
          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          rows={2}
          placeholder="Notizen (optional)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-medium hover:bg-brand-700 disabled:opacity-50"
        >
          {saving ? "Speichern …" : "Training speichern"}
        </button>
      </form>

      <input
        type="search"
        placeholder="Trainings suchen …"
        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
      />
      <ul className="divide-y divide-slate-800 overflow-hidden rounded-xl border border-slate-800">
        {visible.length === 0 && !error && (
          <li className="p-2">
            <EmptyState
              title="Keine Trainings gefunden"
              hint="Erfasse ein Training oder ändere die Suche."
            />
          </li>
        )}
        {visible.map((w) => (
          <li
            key={w.id}
            className="flex items-center justify-between bg-slate-900/40 px-4 py-3"
          >
            <div>
              <p className="font-medium">{w.title}</p>
              <p className="text-xs text-slate-500">
                {new Date(w.performed_at + "T12:00").toLocaleDateString(
                  "de-DE",
                )}
              </p>
            </div>
            <div className="text-right text-sm text-slate-400">
              {w.duration_minutes != null && (
                <span>{formatMinutes(w.duration_minutes)}</span>
              )}
              {w.total_volume_kg != null && (
                <span className="ml-3 text-brand-500">
                  {formatKg(w.total_volume_kg)}
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
