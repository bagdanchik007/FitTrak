import { useLanguage } from "../components/Language";
import { useState, type FormEvent } from "react";
import { Navigate } from "react-router-dom";
import { isAuthenticated } from "../lib/auth";
import { apiFetch } from "../api/client";
import { useResource, send } from "../hooks/useResource";
import { type BodyWeight as BW, fetchWeekDelta } from "../api/bodyWeights";
import { Feedback, Pager } from "../components/Feedback";
import { displayDate, toInputDate } from "../lib/dates";
import { formatKg } from "../lib/format";
import { StatCard } from "../components/StatCard";
type Weight = BW & { note?: string | null };
export function BodyWeight() {
  return isAuthenticated() ? <Weights /> : <Navigate to="/login" replace />;
}
function Weights() {
  const { t: tr } = useLanguage();

  const [edit, select] = useState<Weight>();
  const [page, move] = useState(0);
  const [revision, reset] = useState(0);
  const s = useResource(async () => {
    const [items, count, week, total] = await Promise.all([
      apiFetch<Weight[]>("/body-weights?limit=11&skip=" + page * 10),
      apiFetch<{ count: number }>("/body-weights/count"),
      fetchWeekDelta(),
      apiFetch<{ delta_kg: number | null }>("/body-weights/delta"),
    ]);
    const last = count.count
      ? await apiFetch<Weight>("/body-weights/latest")
      : null;
    return {
      items,
      count: count.count,
      week: week.delta_kg,
      total: total.delta_kg,
      last,
    };
  }, String(page));
  const d = s.data;
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (
      await s.act(
        () =>
          send(
            "/body-weights" + (edit ? "/" + edit.id : ""),
            edit ? "PUT" : "POST",
            {
              weight_kg: Number(f.get("weight")),
              recorded_at: f.get("day"),
              note: f.get("note") || null,
            },
          ),
        "Gewicht gespeichert.",
      )
    ) {
      reset(revision + 1);
      select(undefined);
    }
  }
  return (
    <div className="fitness">
      <h1>{tr("Körpergewicht")}</h1>
      <Feedback state={s} />
      {d && (
        <div className="grid gap-3 sm:grid-cols-3">
          <StatCard
            label={tr("Zuletzt")}
            value={formatKg(d.last?.weight_kg)}
            hint={
              (d.last && displayDate(d.last.recorded_at)) ||
              tr("Noch keine Messung")
            }
          />
          <StatCard label={tr("Änderung · 7 Tage")} value={formatKg(d.week)} />
          <StatCard
            label={tr("Änderung · Gesamt")}
            value={formatKg(d.total)}
            hint={d.count + (" " + tr("Einträge") + "")}
          />
        </div>
      )}
      <form onSubmit={save} key={edit?.id ?? revision} className="panel">
        <h2>{edit ? tr("Eintrag bearbeiten") : tr("Gewicht erfassen")}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label>
            {tr("Gewicht (kg)")}
            <input
              name="weight"
              type="number"
              step="any"
              min="0.01"
              max="500"
              required
              defaultValue={edit?.weight_kg}
            />
          </label>
          <label>
            {tr("Datum")}
            <input
              name="day"
              type="date"
              required
              defaultValue={edit?.recorded_at ?? toInputDate()}
            />
          </label>
        </div>
        <label>
          {tr("Notiz")}
          <input name="note" maxLength={255} defaultValue={edit?.note ?? ""} />
        </label>
        <div className="row">
          <button disabled={s.saving} className="action">
            {tr("Gewicht speichern")}
          </button>
          {edit && (
            <button
              type="button"
              className="secondary"
              onClick={() => select(undefined)}
            >
              {tr("Abbrechen")}
            </button>
          )}
        </div>
      </form>
      {d?.items.slice(0, 10).map((item) => (
        <div key={item.id} className="row border-b border-slate-800 pb-2">
          <div>
            <strong>{formatKg(item.weight_kg)}</strong>
            <p className="muted">
              {displayDate(item.recorded_at)} {item.note}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              className="secondary"
              onClick={() => {
                select(item);
                window.scrollTo(0, 0);
              }}
            >
              {tr("Bearbeiten")}
            </button>
            <button
              className="danger"
              disabled={s.saving}
              onClick={() => {
                if (confirm(tr("Diesen Gewichtseintrag endgültig löschen?"))) {
                  select(undefined);
                  s.act(
                    () => send("/body-weights/" + item.id, "DELETE"),
                    "Eintrag entfernt.",
                  );
                }
              }}
            >
              {tr("Löschen")}
            </button>
          </div>
        </div>
      ))}
      <Pager page={page} move={move} more={(d?.items.length ?? 0) > 10} />
    </div>
  );
}
