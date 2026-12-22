import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  Footprints,
  Flame,
  Dumbbell,
  Sparkles,
  Plus,
  ArrowUpRight,
  type LucideIcon,
} from "lucide-react";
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

const fmt = (n: number) =>
  n.toLocaleString("de-DE", { maximumFractionDigits: 2 });
function Target({
  to,
  title,
  icon: Icon,
  color,
  value,
  goal,
  hint,
}: {
  to: string;
  title: string;
  icon: LucideIcon;
  color: string;
  value?: number;
  goal?: number | null;
  hint: string;
}) {
  const ratio = goal && value != null ? Math.round((value / goal) * 100) : null;
  return (
    <Link
      to={to}
      className="flex items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-900 p-4 hover:border-slate-500"
    >
      <div>
        <span
          className="flex items-center gap-2 text-sm font-bold"
          style={{ color }}
        >
          <Icon size={18} />
          {title}
        </span>
        <div className="my-1">
          <strong className="text-2xl">
            {value == null ? "–" : fmt(value)}
          </strong>
          {goal ? (
            <span className="text-sm text-slate-400"> / {fmt(goal)}</span>
          ) : null}
        </div>
        <span className="text-xs text-slate-400">{hint}</span>
      </div>
      <div
        className="relative grid h-16 w-16 shrink-0 place-items-center"
        style={{ color }}
      >
        <svg className="absolute -rotate-90" viewBox="0 0 64 64" aria-hidden>
          <circle
            cx="32"
            cy="32"
            r="28"
            fill="none"
            strokeWidth="6"
            className="stroke-slate-800"
          />
          {!!ratio && (
            <circle
              cx="32"
              cy="32"
              r="28"
              pathLength="100"
              strokeDasharray={Math.min(ratio, 100) + " 100"}
              stroke="currentColor"
              fill="none"
              strokeWidth="6"
              strokeLinecap="round"
            />
          )}
        </svg>
        <b className="text-xs">
          {ratio === null ? <ArrowUpRight /> : ratio + " %"}
        </b>
      </div>
    </Link>
  );
}
type Point = { date: string; total_volume_kg: number; total_sets: number };
function Chart({ week, series }: { week: Week; series: Point[] }) {
  const [selected, select] = useState(6);
  const points = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(week.from_date + "T12:00");
    d.setDate(d.getDate() + i);
    const date = toInputDate(d);
    const day = series.find((x) => x.date === date);
    return {
      date,
      label: d.toLocaleDateString("de-DE", { weekday: "short" }),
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
        {current.sets === 1 ? "Satz" : "Sätze"}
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
  useDocumentTitle("Übersicht");
  return isAuthenticated() ? <Overview /> : <Navigate to="/login" replace />;
}
function Overview() {
  const state = useResource(loadDay);
  if (!state.data) return <Feedback state={state} />;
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
  } = state.data;
  const cards = [
    ["Trainings gesamt", dash.total_workouts, "/activity"],
    ["Gesamtvolumen", formatKg(dash.total_volume_kg), "/progress"],
    ["Aktive Ziele", goals.active_goals, "/goals"],
    ["Serie in Tagen", streak.current_streak_days, "/streaks"],
  ] as const;
  return (
    <div className="fitness">
      <div className="row">
        <div>
          <p className="muted">
            {new Date().toLocaleDateString("de-DE", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
          <h1 className="sm:!text-3xl">
            Hallo, {user.full_name?.trim().split(" ")[0] || user.email}
          </h1>
        </div>
        <Link to="/workouts" state={{ create: true }} className="action">
          <Plus size={18} />
          Training erfassen
        </Link>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <Target
          to="/steps"
          title="Schritte"
          icon={Footprints}
          color="#58e3c2"
          value={day.log?.steps}
          goal={day.profile?.steps}
          hint={
            day.distance == null
              ? "Schritte eintragen"
              : fmt(day.distance) + " km geschätzt · Eingabe"
          }
        />
        <Target
          to="/nutrition"
          title="Kalorien"
          icon={Flame}
          color="#ffb57d"
          value={day.meals.length ? day.totals.kcal : undefined}
          goal={day.profile?.kcal ?? day.estimate}
          hint={
            !day.meals.length
              ? "Mahlzeit eintragen"
              : day.remaining == null
                ? "kcal erfasst"
                : fmt(Math.abs(day.remaining)) +
                  (day.remaining < 0 ? " kcal über Ziel" : " kcal übrig") +
                  (day.profile?.kcal ? "" : " · geschätzt")
          }
        />
        <Target
          to="/preferences"
          title="Trainings"
          icon={Dumbbell}
          color="#bda6ff"
          value={week.workouts}
          goal={target.weekly_goal}
          hint="Ziel für sieben Tage"
        />
      </div>
      {!!day.meals.length && (
        <Link
          className="row rounded-xl border border-slate-800 p-3 text-sm"
          to="/nutrition"
        >
          <strong>Makros heute →</strong>
          {(["protein", "carbs", "fat"] as const).map((k, i) => (
            <span key={k}>
              {["Eiweiß", "Kohlenhydrate", "Fett"][i]} · {fmt(day.totals[k])}
              {day.profile?.[k] ? " / " + fmt(day.profile[k]!) : ""} g
            </span>
          ))}
        </Link>
      )}
      <div className="grid gap-4 md:grid-cols-5">
        <section className="panel md:col-span-3">
          <div className="row">
            <h2>Wochenbericht</h2>
            <span className="text-xs text-slate-400">
              {displayDate(week.from_date)} – {displayDate(week.to_date)}
            </span>
          </div>
          <div>
            <p className="text-2xl font-bold">
              {formatKg(week.total_volume_kg)}{" "}
              <span className="text-sm font-medium text-slate-400">
                Volumen
              </span>
            </p>
            <p className="muted">
              {days.training_days}{" "}
              {days.training_days === 1 ? "Trainingstag" : "Trainingstage"} ·{" "}
              {week.total_sets} Sätze · {week.total_duration_minutes} min
            </p>
          </div>
          {week.workouts ? (
            <Chart week={week} series={series.volume_last_30_days} />
          ) : (
            <p>Noch kein Training in dieser Woche.</p>
          )}
          <div className="row">
            <span className="muted">
              Davor · {formatKg(trend.previous_7d_volume_kg)}
            </span>
            <Link className="text-sm text-brand-500" to="/progress">
              Kraftverlauf →
            </Link>
          </div>
        </section>
        <section className="panel bg-gradient-to-br from-violet-500/10 to-transparent md:col-span-2">
          <h2 className="flex items-center gap-2 text-violet-300">
            <Sparkles size={20} />
            Dein Coach
          </h2>
          <p className="font-semibold">{info.training}</p>
          <p className="text-sm leading-relaxed text-slate-300">
            {info.recovery}
          </p>
          {split && (
            <p>
              <span className="muted">Möglicher nächster Schwerpunkt</span>
              {terms[split.focus] ?? split.label}
            </p>
          )}
          <Link className="secondary w-full" to="/coach">
            Coach fragen →
          </Link>
        </section>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {cards.map(([label, value, to]) => (
          <Link
            className="rounded-xl border border-slate-800 p-3 hover:bg-slate-900"
            key={label}
            to={to}
          >
            <span className="muted">{label}</span>
            <b className="text-lg">{String(value ?? "–")}</b>
          </Link>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {[
          ["workouts", "Trainings"],
          ["exercises", "Übungssuche"],
          ["templates", "Trainingspläne (" + plans.count + ")"],
          ["activity", "Verlauf"],
        ].map(([path, label]) => (
          <Link key={path} to={"/" + path} className="secondary">
            {label}
          </Link>
        ))}
      </div>
    </div>
  );
}
