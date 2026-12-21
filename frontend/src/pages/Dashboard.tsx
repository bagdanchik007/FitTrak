import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { me } from "../api/auth";
import { fetchDashboard, fetchStreak, fetchWorkouts } from "../api/dashboard";
import { apiFetch } from "../api/client";
import { fetchInsights, terms, type Insights } from "../api/ai";
import { displayDate } from "../lib/dates";
import { formatKg } from "../lib/format";
import { fetchNextSplit } from "../api/plan";
import { isAuthenticated } from "../lib/auth";
import { LoadingBlock } from "../components/LoadingBlock";
import { Avatar } from "../components/Avatar";
import { StatCard } from "../components/StatCard";
type Week = {
  from_date: string;
  to_date: string;
  workouts: number;
  total_sets: number;
  total_volume_kg: number;
  total_duration_minutes: number;
};
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import type { Dashboard as Dash, UserMe, Workout } from "../types/api";

function VolumeChart({ workouts }: { workouts: Workout[] }) {
  const points = workouts
    .slice(0, 7)
    .reverse()
    .map((w) => Number(w.total_volume_kg ?? 0));
  const max = Math.max(...points, 1);
  const w = 320;
  const h = 100;
  const barW = points.length ? w / points.length - 6 : 0;

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
      <p className="text-xs uppercase tracking-wide text-slate-500 mb-3">
        Volumen der letzten Trainings (kg)
      </p>
      {points.length === 0 ? (
        <p className="text-sm text-slate-500">Noch kein Training erfasst.</p>
      ) : (
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="w-full max-w-md h-28"
          role="img"
          aria-label="Volumen je Training in kg"
        >
          {points.map((v, i) => {
            const barH = (v / max) * (h - 10);
            const x = i * (barW + 6) + 4;
            const y = h - barH;
            return (
              <rect
                key={i}
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx={3}
                className="fill-sky-500"
              >
                <title>{formatKg(v)}</title>
              </rect>
            );
          })}
        </svg>
      )}
    </div>
  );
}

export function Dashboard() {
  useDocumentTitle("Übersicht");
  const navigate = useNavigate();
  const [user, setUser] = useState<UserMe | null>(null);
  const [dash, setDash] = useState<Dash | null>(null);
  const [streak, setStreak] = useState<Record<string, unknown> | null>(null);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [week, report] = useState<Week>();
  const [previous, compare] = useState(0);
  const [info, hints] = useState<Insights>();
  const [active, goals] = useState(0);
  const [nextSplit, setNextSplit] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated()) {
      navigate("/login");
      return;
    }
    Promise.all([
      me(),
      fetchDashboard(),
      fetchStreak(),
      fetchWorkouts(),
      apiFetch<Week>("/summary/weekly"),
      apiFetch<{ previous_7d_volume_kg: number }>("/summary/volume-trend"),
      fetchInsights(),
      apiFetch<{ active_goals: number }>("/goals/active-count"),
    ])
      .then(async ([u, d, s, w, weekly, trend, insights, goal]) => {
        const list = w.filter((x) => x.performed_at <= weekly.to_date);
        report(weekly);
        compare(trend.previous_7d_volume_kg);
        hints(insights);
        goals(goal.active_goals);
        setUser(u);
        setDash(d);
        setStreak(s);
        setWorkouts(list);
        try {
          const lastTitle = list[0]?.title;
          const focusGuess = lastTitle
            ? lastTitle.toLowerCase().split(/\s+/)[0]
            : undefined;
          const plan = await fetchNextSplit(focusGuess);
          setNextSplit(terms[plan.focus] ?? plan.label);
        } catch {
          setNextSplit(null);
        }
      })
      .catch((e) =>
        setError(
          e instanceof Error
            ? e.message
            : "Übersicht konnte nicht geladen werden",
        ),
      );
  }, [navigate]);

  if (error) {
    return <p className="text-red-400 text-sm">{error}</p>;
  }
  if (!user) {
    return <LoadingBlock label="Übersicht wird geladen …" />;
  }

  const cards = [
    { label: "Trainings gesamt", value: dash?.total_workouts ?? "—" },
    {
      label: "Gesamtvolumen (kg)",
      value: dash?.total_volume_kg?.toLocaleString("de-DE") ?? "—",
    },
    { label: "Aktive Ziele", value: active ?? "—" },
    { label: "Serie (Tage)", value: streak?.current_streak_days ?? "—" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Avatar name={user.full_name || user.email} />
        <div>
          <h1 className="text-2xl font-bold">Übersicht</h1>
          <p className="text-slate-400 text-sm">
            Hallo, {user.full_name || user.email}
          </p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <StatCard key={c.label} label={c.label} value={String(c.value)} />
        ))}
      </div>
      {week && info && (
        <section className="panel">
          <div className="flex flex-wrap justify-between gap-2">
            <h2 className="text-xl font-semibold">Wochenbericht</h2>
            <span className="muted">
              {displayDate(week.from_date)} – {displayDate(week.to_date)}
            </span>
          </div>
          <p className="text-emerald-300">{info.training}</p>
          <p>
            {week.total_sets} Sätze · {week.total_duration_minutes} min ·{" "}
            {formatKg(week.total_volume_kg)} Volumen
          </p>
          <p className="muted">
            Vorherige sieben Tage · {formatKg(previous)} Volumen
          </p>
          <p>{info.recovery}</p>
          {nextSplit && <p>Vorschlag für das nächste Training · {nextSplit}</p>}
          <div className="flex flex-wrap gap-4 text-emerald-400">
            <Link to="/progress">Kraftverlauf →</Link>
            <Link to="/coach">Persönliche Hinweise →</Link>
          </div>
        </section>
      )}
      <VolumeChart workouts={workouts} />
      <Link
        to="/activity"
        className="mr-4 inline-block text-sm text-brand-500 hover:underline"
      >
        Verlauf öffnen →
      </Link>
      <Link
        to="/workouts"
        className="inline-block text-sm text-brand-500 hover:underline"
      >
        Trainings ansehen →
      </Link>
    </div>
  );
}
