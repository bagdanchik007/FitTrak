import { useLanguage } from "../components/Language";
import { Activity, CirclePlay, ClipboardList, Radio, X } from "lucide-react";
import { Results } from "../components/MuscleLab";
import { ExerciseMotion } from "./Exercises";
import { useLocation, Link } from "react-router-dom";
import type { Template } from "../api/templates";
import { fetchExercises, type Exercise, de, seed } from "../api/exercises";
import { useRef, FormEvent, useEffect, useState } from "react";
import { History, SetHint } from "../components/History";
import { apiFetch } from "../api/client";
import { send, useResource } from "../hooks/useResource";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { useNavigate } from "react-router-dom";
import { createWorkout } from "../api/workouts";
import { isAuthenticated } from "../lib/auth";
import { ErrorBanner } from "../components/ErrorBanner";
import { toInputDate } from "../lib/dates";

export function Workouts() {
  const { t: tr } = useLanguage();

  useDocumentTitle(tr("Trainings"));
  const navigate = useNavigate();
  const { search } = useLocation();
  const [analysis, showAnalysis] = useState(false);
  const showMuscles = search === "?view=muscles" || analysis;
  const dialog = useRef<HTMLDialogElement>(null);
  const [exercise, select] = useState("");
  const preview = (id: string) => {
    select(id);
    dialog.current?.showModal();
  };
  const [revision, refresh] = useState(0);
  const [notice, notify] = useState("");
  const [loading, wait] = useState(true);
  const initial = useLocation().state;
  const [expanded, expand] = useState(!!(initial?.plan || initial?.create));
  const advice = useResource(
    () =>
      expanded && isAuthenticated()
        ? apiFetch<Record<string, string>>("/templates/progression")
        : Promise.resolve({} as Record<string, string>),
    String(expanded),
  );
  const [error, setError] = useState<string | null>(null);
  const plan = useLocation().state?.plan as Template | undefined;
  const [title, setTitle] = useState(plan?.name ?? "");
  const [catalog, update] = useState<Exercise[]>([]);
  const current = catalog.find((c) => c.id === exercise);
  const [sets, edit] = useState(() =>
    [...(plan?.items ?? [])]
      .sort((a, b) => a.sort_order - b.sort_order)
      .flatMap((x) =>
        Array.from({ length: x.target_sets }, () => ({
          id: x.exercise_id,
          reps: String(x.target_reps ?? ""),
          kg: "",
          rpe: "",
        })),
      ),
  );
  function change(index: number, patch: Partial<(typeof sets)[number]>) {
    edit(sets.map((x, i) => (i === index ? { ...x, ...patch } : x)));
  }
  const [performedAt, setPerformedAt] = useState(toInputDate());
  const [duration, setDuration] = useState(String(initial?.minutes ?? 45));
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isAuthenticated()) {
      navigate("/login");
      return;
    }
    fetchExercises()
      .then(update)
      .catch(() => setError("Übungen nicht verfügbar."))
      .finally(() => wait(false));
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
          rpe: x.rpe ? Number(x.rpe) : null,
          weight_kg: x.kg === "" ? null : Number(x.kg),
        })),
        performed_at: performedAt,
        duration_minutes: mins && !Number.isNaN(mins) ? mins : null,
        notes: notes.trim() || null,
      });
      edit([]);
      setTitle("");
      if (initial) navigate("/workouts", { replace: true, state: null });
      setNotes("");
      setPerformedAt(toInputDate());
      refresh((x) => x + 1);
      notify("Training gespeichert.");
      expand(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Speichern fehlgeschlagen");
    } finally {
      setSaving(false);
    }
  }

  async function savePlan() {
    if (!title.trim() || !sets.length || sets.some((s) => !s.id)) {
      setError("Gib einen Titel ein und wähle Übungen aus.");
      return;
    }
    const items = sets.map((x, i) => ({
      exercise_id: x.id,
      target_reps: x.reps ? Number(x.reps) : null,
      target_sets: 1,
      sort_order: i,
    }));
    setSaving(true);
    setError(null);
    try {
      await send("/templates", "POST", {
        name: title.trim(),
        description: notes.trim(),
        items,
      });
      notify(
        "Vorlage unter Trainingspläne gespeichert. Das Training ist noch nicht verbucht.",
      );
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Vorlage konnte nicht gespeichert werden.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{tr("Training")}</h1>
      {error && (
        <ErrorBanner message={tr(error)} onDismiss={() => setError(null)} />
      )}

      <p role="status" className="text-brand-700 empty:hidden">
        {tr(notice)}
      </p>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        <button
          className="action col-span-2 sm:col-span-1 justify-center"
          aria-expanded={expanded}
          onClick={() => expand(!expanded)}
        >
          {expanded ? tr("Eingabe einklappen") : tr("+ Training erfassen")}
        </button>
        <Link
          className="secondary inline-flex justify-center items-center gap-2 text-center"
          to="/live"
        >
          <Radio size={18} />
          {tr("Live-Training")}
        </Link>
        <Link
          className="secondary inline-flex justify-center items-center gap-2 text-center"
          to="/templates"
        >
          <ClipboardList size={18} />
          {tr("Trainingspläne")}
        </Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <button
          className="panel flex items-center gap-3 text-left hover:border-orange-500"
          aria-expanded={showMuscles}
          onClick={() => {
            if (search === "?view=muscles") {
              navigate("/workouts", { replace: true });
              showAnalysis(false);
            } else showAnalysis(!analysis);
          }}
        >
          <Activity className="text-brand-500 shrink-0" size={26} />
          <span className="flex-1">
            <strong className="block">{tr("Belastung & Erholung")}</strong>
            <span className="muted">3D · {tr("Trainingshäufigkeit")}</span>
          </span>
          <span aria-hidden>{showMuscles ? "−" : "+"}</span>
        </button>
        <button
          className="panel flex items-center gap-3 text-left hover:border-orange-500"
          onClick={() =>
            catalog.length ? preview(catalog[0].id) : navigate("/exercises")
          }
          disabled={loading}
        >
          <CirclePlay className="text-brand-500 shrink-0" size={26} />
          <span className="flex-1">
            <strong className="block">{tr("Übungsvorschau")}</strong>
            <span className="muted">3D · {tr("Übungssuche")}</span>
          </span>
          <span aria-hidden>›</span>
        </button>
      </div>
      {showMuscles && (
        <section className="panel" key={revision}>
          <h2>3D · {tr("Belastung & Erholung")}</h2>
          <Results />
        </section>
      )}
      <dialog
        ref={dialog}
        onClose={() => select("")}
        aria-label={tr("Übungsvorschau")}
        className="m-auto w-[94vw] max-w-2xl max-h-[92dvh] rounded-2xl bg-neutral-900 text-white backdrop:bg-black/80"
      >
        {current && (
          <>
            <header className="sticky top-0 z-10 bg-neutral-900 p-3 border-b border-neutral-700">
              <div className="flex items-center justify-between">
                <strong>{tr("Übungsvorschau")}</strong>
                <button
                  className="secondary"
                  aria-label={tr("Schließen")}
                  onClick={() => dialog.current?.close()}
                >
                  <X size={20} />
                </button>
              </div>
              <select
                aria-label={tr("Übung")}
                className="field w-full"
                value={current.id}
                onChange={(e) => {
                  select(e.target.value);
                  dialog.current?.scrollTo(0, 0);
                }}
              >
                {catalog.map((c) => (
                  <option key={c.id} value={c.id}>
                    {tr(de(c.name))}
                  </option>
                ))}
              </select>
            </header>
            <div className="space-y-3 p-3">
              <ExerciseMotion x={current} />
              {current.guide?.steps?.map((step, i) => (
                <p key={i}>
                  {i + 1}. {tr(step)}
                </p>
              ))}
              <Link
                className="secondary"
                target="_blank"
                rel="noopener"
                to={"/exercises?exercise=" + encodeURIComponent(current.id)}
              >
                {tr("Übungskatalog öffnen")} ↗
              </Link>
            </div>
          </>
        )}
      </dialog>
      {expanded && (
        <form
          onSubmit={onCreate}
          className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/50 p-4"
        >
          <h2 className="text-sm font-medium text-slate-300">
            {tr("Training erfassen")}
          </h2>
          <input
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
            aria-label={tr("Trainingstitel")}
            placeholder={tr("Titel, z. B. Beintraining")}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            maxLength={150}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs text-slate-500">
              {tr("Datum")}
              <input
                type="date"
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
                value={performedAt}
                onChange={(e) => setPerformedAt(e.target.value)}
                required
              />
            </label>
            <label className="block text-xs text-slate-500">
              {tr("Dauer (Minuten)")}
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
            <legend className="font-semibold">{tr("Absolvierte Sätze")}</legend>
            <p className="muted">
              {tr(
                "Übernimm nur ausgeführte Sätze und passe Wiederholungen und Zusatzgewicht an.",
              )}
            </p>
            {sets.map((x, i) => (
              <div
                className="grid grid-cols-3 gap-2 rounded-xl bg-slate-950/50 p-3 sm:grid-cols-7"
                key={i}
              >
                <label className="col-span-3 muted">
                  {tr("Satz")} {i + 1} {tr("· Übung")}
                  <select
                    className="field"
                    required
                    value={x.id}
                    onChange={(e) => change(i, { id: e.target.value })}
                  >
                    <option value="">{tr("Bitte wählen")}</option>
                    {catalog.map((c) => (
                      <option key={c.id} value={c.id}>
                        {tr(de(c.name))}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="muted">
                  {tr("Wdh.")}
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
                <label className="muted">
                  {tr("Belastung")}
                  <input
                    className="field"
                    placeholder="1–10"
                    type="number"
                    min={1}
                    max={10}
                    step="0.5"
                    value={x.rpe}
                    onChange={(e) => change(i, { rpe: e.target.value })}
                  />
                </label>
                <button
                  type="button"
                  className="text-sm text-rose-300"
                  onClick={() => edit(sets.filter((_, j) => j !== i))}
                >
                  {tr("Entfernen")}
                </button>
                {x.id && (
                  <button
                    type="button"
                    className="secondary col-span-full"
                    onClick={() => preview(x.id)}
                  >
                    ▷ {tr("Übungsvorschau")} ·{" "}
                    {tr(de(catalog.find((c) => c.id === x.id)?.name))}
                  </button>
                )}
                {x.id &&
                  !sets
                    .slice(0, i)
                    .some((previous) => previous.id === x.id) && (
                    <p className="col-span-full text-sm text-brand-700">
                      {advice.pending
                        ? tr("Verlauf wird geladen …")
                        : advice.error
                          ? tr("Trainingshinweis nicht verfügbar.")
                          : (advice.data?.[x.id] ??
                            tr("Noch kein vorheriger Satz für diese Übung."))}
                    </p>
                  )}
              </div>
            ))}
            {sets.length > 0 && <SetHint sets={sets} />}
            {loading ? (
              <p role="status">{tr("Übungen werden geladen …")}</p>
            ) : catalog.length ? (
              <button
                type="button"
                className="text-brand-700"
                disabled={sets.length >= 100}
                onClick={() =>
                  edit([
                    ...sets,
                    sets[sets.length - 1] ?? {
                      id: "",
                      reps: "",
                      kg: "",
                      rpe: "",
                    },
                  ])
                }
              >
                {tr("+ Satz hinzufügen")}
              </button>
            ) : (
              <button
                type="button"
                className="text-brand-700"
                onClick={() =>
                  seed()
                    .then(fetchExercises)
                    .then(update)
                    .catch(() =>
                      setError("Übungen konnten nicht geladen werden."),
                    )
                }
              >
                {tr("Standardübungen ergänzen")}
              </button>
            )}
          </fieldset>
          <textarea
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
            rows={2}
            placeholder={tr("Notizen (optional)")}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <button
            type="submit"
            disabled={saving || loading}
            className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-medium hover:bg-brand-700 disabled:opacity-50"
          >
            {saving ? tr("Speichern …") : tr("Training speichern")}
          </button>
          <button
            type="button"
            disabled={saving || loading}
            onClick={savePlan}
            className="secondary ml-1"
          >
            {tr("Als Vorlage speichern")}
          </button>
          {error && <ErrorBanner message={tr(error)} />}
          {notice && <p role="status">{tr(notice)}</p>}
        </form>
      )}
      <History key={revision} catalog={catalog} />
    </div>
  );
}
