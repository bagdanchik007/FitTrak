import { MuscleLab } from "../components/MuscleLab";
import { useLanguage } from "../components/Language";
import { DashboardOrder } from "../components/DashboardOrder";
import { WaterCard } from "../components/WaterCard";
import { useState } from "react";
import { InstallAppButton } from "../components/InstallAppButton";
import { Link, Navigate } from "react-router-dom";
import { Flame, Dumbbell, Sparkles, Plus } from "lucide-react";
import { useResource } from "../hooks/useResource";
import { Feedback } from "../components/Feedback";
import type { Report } from "./Daily";
import { toInputDate } from "../lib/dates";
import { me } from "../api/auth";
import { fetchDashboard, fetchStreak, fetchWorkouts } from "../api/dashboard";
import { apiFetch } from "../api/client";
import { fetchInsights, terms } from "../api/ai";
import { displayDate } from "../lib/dates";
import { formatKg } from "../lib/format";
import { fetchNextSplit } from "../api/plan";
import { isAuthenticated } from "../lib/auth";
type Week = {
  from_date: string;
  to_date: string;
  workouts: number;
  total_sets: number;
  total_volume_kg: number;
  total_duration_minutes: number;
};
import { useDocumentTitle } from "../hooks/useDocumentTitle";

function ActivityCard({ day }: { day: Report }) {
  const { t: tr, lang } = useLanguage();
  const fmt = new Intl.NumberFormat(lang, { maximumFractionDigits: 2 }).format;

  const steps = day.log?.steps,
    goal = day.profile?.steps;
  const percent =
    steps != null && goal ? Math.round((100 * steps) / goal) : null;
  return (
    <Link to="/steps" className="activity-hero">
      <div className="step-dial">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle
            cx="60"
            cy="60"
            r="54"
            fill="none"
            stroke="#333"
            strokeWidth="10"
          />
          {percent != null && percent > 0 && (
            <circle
              cx="60"
              cy="60"
              r="54"
              pathLength="100"
              strokeDasharray={Math.min(percent, 100) + " 100"}
              transform="rotate(-90 60 60)"
              fill="none"
              stroke="var(--accent)"
              strokeWidth="10"
              strokeLinecap="round"
            />
          )}
        </svg>
        <strong>{steps == null ? "–" : fmt(steps)}</strong>
        <small>{tr("Schritte")}</small>
      </div>
      <div>
        <h2>{tr("Deine Aktivität")}</h2>
        <p>
          {steps == null
            ? tr("Schritte eintragen")
            : percent == null
              ? tr("Schrittziel festlegen")
              : fmt(percent) + " % " + tr("des Schrittziels")}
        </p>
        {day.distance != null && (
          <b>
            {fmt(day.distance)} km{" "}
            {day.log?.distance_m == null ? tr("geschätzt") : tr("zurückgelegt")}
          </b>
        )}
      </div>
    </Link>
  );
}
type Point = { date: string; total_volume_kg: number; total_sets: number };
function Chart({ week, series }: { week: Week; series: Point[] }) {
  const { t: tr, lang } = useLanguage();

  const [selected, select] = useState(6);
  const points = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(week.from_date + "T12:00");
    d.setDate(d.getDate() + i);
    const date = toInputDate(d);
    const day = series.find((x) => x.date === date);
    return {
      date,
      label: d.toLocaleDateString(lang, { weekday: "short" }),
      kg: day?.total_volume_kg ?? 0,
      sets: day?.total_sets ?? 0,
    };
  });
  const max = Math.max(1, ...points.map((x) => x.kg));
  const current = points[selected];
  return (
    <div>
      <div className="grid grid-cols-7 border-y border-slate-700 py-2">
        {points.map((x, i) => (
          <button
            key={x.date}
            aria-label={displayDate(x.date) + " · " + formatKg(x.kg)}
            aria-pressed={i === selected}
            onClick={() => select(i)}
            className={
              "flex h-32 flex-col items-center justify-end gap-2 rounded-lg text-xs hover:bg-slate-800 " +
              (i === selected
                ? "bg-brand-500/10 text-brand-500"
                : "text-slate-400")
            }
          >
            <span
              className={
                "w-1/2 max-w-10 rounded-t-md " +
                (x.kg
                  ? "bg-gradient-to-t from-brand-600 to-brand-500"
                  : "bg-slate-700")
              }
              style={{ height: Math.max(3, (86 * x.kg) / max) }}
            />
            {x.label}
          </button>
        ))}
      </div>
      <p className="pt-3 text-sm text-brand-500" aria-live="polite">
        {displayDate(current.date)} · {formatKg(current.kg)} · {current.sets}{" "}
        {current.sets === 1 ? tr("Satz") : tr("Sätze")}
      </p>
    </div>
  );
}
async function loadDay() {
  const [
    user,
    dash,
    streak,
    workouts,
    week,
    trend,
    info,
    goals,
    day,
    target,
    days,
    series,
    plans,
  ] = await Promise.all([
    me(),
    fetchDashboard(),
    fetchStreak(),
    fetchWorkouts(),
    apiFetch<Week>("/summary/weekly"),
    apiFetch<{ previous_7d_volume_kg: number }>("/summary/volume-trend"),
    fetchInsights(),
    apiFetch<{ active_goals: number }>("/goals/active-count"),
    apiFetch<Report>("/daily/" + toInputDate()),
    apiFetch<{ weekly_goal: number }>("/summary/weekly-goal"),
    apiFetch<{ training_days: number }>("/summary/training-days"),
    apiFetch<{ volume_last_30_days: Point[] }>("/progress/summary?days=7"),
    apiFetch<{ count: number }>("/templates/count"),
  ]);
  const title =
    workouts.find((w) => w.performed_at <= week.to_date)?.title ?? "";
  const focus = /push|drück/i.test(title)
    ? "push"
    : /pull|zug/i.test(title)
      ? "pull"
      : /legs|beine/i.test(title)
        ? "legs"
        : undefined;
  const split = await fetchNextSplit(focus).catch(() => null);
  return {
    user,
    dash,
    streak,
    week,
    trend,
    info,
    goals,
    day,
    target,
    days,
    series,
    plans,
    split,
  };
}
export function Dashboard() {
  const { t: tr } = useLanguage();

  useDocumentTitle(tr("Übersicht"));
  return isAuthenticated() ? <Overview /> : <Navigate to="/login" replace />;
}
function Overview() {
  const state = useResource(loadDay);
  if (!state.data) return <Feedback state={state} />;
  return <DayView key={state.data.user.id} data={state.data} />;
}
function DayView({ data }: { data: Awaited<ReturnType<typeof loadDay>> }) {
  const { t: tr, lang } = useLanguage();
  const fmt = new Intl.NumberFormat(lang, { maximumFractionDigits: 2 }).format;

  const key = "fittrack.dashboard." + data.user.id;
  const [compact, setCompact] = useState(
    () => localStorage.getItem(key) === "compact",
  );
  const {
    user,
    dash,
    streak,
    week,
    trend,
    info,
    goals,
    day,
    target,
    days,
    series,
    plans,
    split,
  } = data;
  const cards = [
    ["Trainings gesamt", dash.total_workouts, "/activity"],
    ["Gesamtvolumen", formatKg(dash.total_volume_kg), "/progress"],
    ["Aktive Ziele", goals.active_goals, "/goals"],
    ["Serie in Tagen", streak.current_streak_days, "/streaks"],
  ] as const;
  return (
    <div className="fitness">
      <div className="row">
        <div className="min-w-0">
          <p className="muted mb-3">
            {new Date().toLocaleDateString(lang, {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
          <h1 className="greeting break-words">
            {tr("Hallo")}, {user.full_name?.trim().split(" ")[0] || user.email}!
          </h1>
        </div>
      </div>
      <DashboardOrder
        key={key}
        account={key}
        blocks={{
          activity: <ActivityCard day={day} />,
          metrics: (
            <div className="quick-metrics">
              <Link to="/nutrition">
                <Flame aria-hidden />
                {tr("Erfasste Kalorien")}
                <strong>
                  {day.meals.length ? fmt(day.totals.kcal) : "–"}{" "}
                  <small>kcal</small>
                </strong>
                <small>
                  {!day.meals.length
                    ? tr("Mahlzeit eintragen")
                    : day.remaining == null
                      ? tr("Tagesziel festlegen")
                      : fmt(Math.abs(day.remaining)) +
                        " kcal " +
                        (day.remaining < 0 ? tr("über Ziel") : tr("übrig")) +
                        (day.profile?.kcal ? "" : " · geschätzt")}
                </small>
              </Link>
              <Link to="/preferences">
                <Dumbbell aria-hidden className="-rotate-45" />
                {tr("Trainings · letzte 7 Tage")}
                <strong>
                  {week.workouts} / {target.weekly_goal}
                </strong>
                <small>{tr("Wochenziel anpassen")}</small>
              </Link>
            </div>
          ),
          actions: (
            <div className="flex flex-wrap gap-2">
              <Link to="/workouts" state={{ create: true }} className="action">
                <Plus size={18} />
                {tr("Training erfassen")}
              </Link>
              <Link className="secondary" to="/nutrition">
                {tr("Mahlzeit eintragen")}
              </Link>
              <Link className="secondary" to="/body-weight">
                {tr("Gewicht eintragen")}
              </Link>
            </div>
          ),
          water: <WaterCard />,
        }}
      />
      <MuscleLab />
      {!!day.meals.length && (
        <Link
          className="row rounded-xl border border-slate-800 p-3 text-sm"
          to="/nutrition"
        >
          <strong>{tr("Makros heute →")}</strong>
          {(["protein", "carbs", "fat"] as const).map((k, i) => (
            <span key={k}>
              {tr(["Eiweiß", "Kohlenhydrate", "Fett"][i])} ·{" "}
              {fmt(day.totals[k])}
              {day.profile?.[k] ? " / " + fmt(day.profile[k]!) : ""} g
            </span>
          ))}
        </Link>
      )}
      <button
        className="secondary"
        aria-expanded={!compact}
        onClick={() => {
          localStorage.setItem(key, compact ? "full" : "compact");
          setCompact(!compact);
        }}
      >
        {compact
          ? tr("Wochenbericht und Coach anzeigen")
          : tr("Wochenbericht und Coach ausblenden")}
      </button>
      {!compact && (
        <div className="grid gap-4 md:grid-cols-5">
          <section className="panel md:col-span-3">
            <div className="row">
              <h2>{tr("Wochenbericht")}</h2>
              <span className="text-xs text-slate-400">
                {displayDate(week.from_date)} – {displayDate(week.to_date)}
              </span>
            </div>
            <div>
              <p className="text-2xl font-bold">
                {formatKg(week.total_volume_kg)}{" "}
                <span className="text-sm font-medium text-slate-400">
                  {tr("Volumen")}
                </span>
              </p>
              <p className="muted">
                {days.training_days}{" "}
                {days.training_days === 1
                  ? tr("Trainingstag")
                  : tr("Trainingstage")}{" "}
                · {week.total_sets} {tr("Sätze ·")}{" "}
                {week.total_duration_minutes} min
              </p>
            </div>
            {week.workouts ? (
              <Chart week={week} series={series.volume_last_30_days} />
            ) : (
              <p>{tr("Noch kein Training in dieser Woche.")}</p>
            )}
            <div className="row">
              <span className="muted">
                {tr("Davor ·")} {formatKg(trend.previous_7d_volume_kg)}
              </span>
              <Link className="text-sm text-brand-500" to="/progress">
                {tr("Kraftverlauf →")}
              </Link>
            </div>
          </section>
          <section className="panel bg-gradient-to-br from-brand-500/10 to-transparent md:col-span-2">
            <h2 className="flex items-center gap-2 text-brand-700">
              <Sparkles size={20} />
              {tr("Dein Coach")}
            </h2>
            <p className="font-semibold">{tr(info.training)}</p>
            <p className="text-sm leading-relaxed text-slate-300">
              {tr(info.recovery)}
            </p>
            {split && (
              <p>
                <span className="muted">
                  {tr("Möglicher nächster Schwerpunkt")}
                </span>
                {tr(terms[split.focus] ?? split.label)}
              </p>
            )}
            <Link className="secondary w-full" to="/coach">
              {tr("Coach fragen →")}
            </Link>
          </section>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {cards.map(([label, value, to]) => (
          <Link
            className="rounded-xl border border-slate-800 p-3 hover:bg-slate-900"
            key={label}
            to={to}
          >
            <span className="muted">{tr(label)}</span>
            <b className="text-lg">{String(value ?? "–")}</b>
          </Link>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {[
          ["workouts", "Trainings"],
          ["exercises", "Übungssuche"],
          ["templates", tr("Trainingspläne") + " (" + plans.count + ")"],
          ["activity", "Verlauf"],
        ].map(([path, label]) => (
          <Link key={path} to={"/" + path} className="secondary">
            {tr(label)}
          </Link>
        ))}
      </div>
      <InstallAppButton />
    </div>
  );
}
