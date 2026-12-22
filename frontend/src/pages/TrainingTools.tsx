import { de } from "../api/exercises";
import { terms, fetchInsights, type Insights } from "../api/ai";
import { useEffect, useState } from "react";
import { ErrorBanner } from "../components/ErrorBanner";
import { LoadingBlock } from "../components/LoadingBlock";

import { Navigate } from "react-router-dom";
import { suggestWorkout, type WorkoutSuggestion } from "../api/ai";
import { isAuthenticated } from "../lib/auth";

export function TrainingTools() {
  const [info, setInfo] = useState<Insights>();
  const [focus, choose] = useState("");
  const [experience, level] = useState("intermediate");
  const [suggestion, setSuggestion] = useState<WorkoutSuggestion | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated())
      fetchInsights()
        .then(setInfo)
        .catch(() =>
          setError("Persönliche Hinweise konnten nicht geladen werden."),
        );
  }, []);
  if (!isAuthenticated()) return <Navigate to="/login" replace />;

  async function onSuggest() {
    setError(null);
    setLoading(true);
    try {
      const s = await suggestWorkout({ experience, focus: focus || undefined });
      setSuggestion(s);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Vorschlag nicht verfügbar");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      {info ? (
        <section className="panel">
          <h2>Deine Hinweise für heute</h2>
          {[info.training, info.recovery, info.steps, info.nutrition].map(
            (x) => (
              <p className="text-sm text-slate-300" key={x}>
                {x}
              </p>
            ),
          )}
        </section>
      ) : (
        !error && <LoadingBlock label="Hinweise werden geladen …" />
      )}
      {loading && <LoadingBlock label="Antwort wird vorbereitet …" />}
      {error && (
        <ErrorBanner message={error} onDismiss={() => setError(null)} />
      )}

      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 space-y-3">
        <h2 className="font-medium">Trainingsvorschlag</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="muted">
            Erfahrung
            <select
              disabled={loading}
              className="field"
              value={experience}
              onChange={(e) => {
                level(e.target.value);
                setSuggestion(null);
              }}
            >
              <option value="beginner">Einstieg</option>
              <option value="intermediate">Mit Erfahrung</option>
              <option value="advanced">Fortgeschritten</option>
            </select>
          </label>
          <label className="muted">
            Schwerpunkt
            <select
              className="field"
              disabled={loading}
              value={focus}
              onChange={(e) => {
                choose(e.target.value);
                setSuggestion(null);
              }}
            >
              <option value="">Automatisch</option>
              {["push", "pull", "legs", "upper", "full_body"].map((key) => (
                <option key={key} value={key}>
                  {terms[key]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={onSuggest}
          className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-medium hover:bg-brand-700 disabled:opacity-50 touch-target"
        >
          Nächstes Training vorschlagen
        </button>
        {suggestion && (
          <div className="text-sm space-y-2">
            <p>
              Schwerpunkt ·{" "}
              <span className="text-brand-500">{terms[suggestion.focus]}</span>{" "}
              · lokaler Vorschlag
            </p>
            <ul className="list-disc pl-5 space-y-1 text-slate-300">
              {suggestion.exercises.map((ex) => (
                <li key={terms[ex.name] ?? de(ex.name)}>
                  {terms[ex.name] ?? de(ex.name)} — {ex.sets}×{ex.reps} (
                  {ex.rest_seconds} s Pause)
                </li>
              ))}
            </ul>
            <p className="text-slate-500 text-xs">
              {focus
                ? "Dein gewählter Schwerpunkt."
                : "Automatische Auswahl anhand erkennbarer Trainingstitel, sonst nach fester Reihenfolge."}{" "}
              Plane ein bis zwei Wiederholungen Reserve ein.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
