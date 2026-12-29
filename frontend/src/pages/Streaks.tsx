import { useLanguage } from "../components/Language";
import { Navigate } from "react-router-dom";
import { useResource } from "../hooks/useResource";
import { Feedback } from "../components/Feedback";
import { apiFetch } from "../api/client";
import { displayDate } from "../lib/dates";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { fetchConsistency, fetchStreak } from "../api/streaks";
import { isAuthenticated } from "../lib/auth";
import { StatCard } from "../components/StatCard";

export function Streaks() {
  const { t: tr } = useLanguage();

  useDocumentTitle(tr("Trainingsserie"));
  return isAuthenticated() ? <Summary /> : <Navigate to="/login" replace />;
}
function Summary() {
  const { t: tr } = useLanguage();

  const state = useResource(() =>
    Promise.all([
      fetchStreak(),
      fetchConsistency(),
      apiFetch<{ last_workout_date: string | null; rest_days: number | null }>(
        "/streaks/me/recovery",
      ),
    ]),
  );
  if (!state.data) return <Feedback state={state} />;
  const [s, c, r] = state.data;
  return (
    <div className="fitness">
      <h1>{tr("Trainingsserie")}</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard
          label={tr("Aktuelle Serie (Tage)")}
          value={String(s.current_streak_days)}
        />
        <StatCard
          label={tr("Längste Serie (Tage)")}
          value={String(s.longest_streak_days)}
        />
        <StatCard
          label={tr("Trainingstage insgesamt")}
          value={String(s.total_workout_days)}
        />
        <StatCard
          label={tr("Anteil der Trainingstage")}
          value={Math.round(Number(c.score) * 100) + " %"}
          hint="Letzte 28 Tage"
        />
      </div>
      <section className="panel">
        <h2>{tr("Trainingspause")}</h2>
        {r.last_workout_date ? (
          <p>
            {tr("Letztes Training am")} {displayDate(r.last_workout_date)}{" "}
            {tr("· vergangene Tage")} {r.rest_days}
            {tr(". Das ist eine zeitliche Orientierung für deine Erholung.")}
          </p>
        ) : (
          <p>{tr("Noch kein Training erfasst.")}</p>
        )}
      </section>
    </div>
  );
}
