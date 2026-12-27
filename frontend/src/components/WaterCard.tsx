import { useEffect, useState } from "react";
import { ChevronDown, Droplet, RefreshCw } from "lucide-react";
import { apiFetch } from "../api/client";
import { send, useResource } from "../hooks/useResource";
import { displayDate, toInputDate } from "../lib/dates";
import { Feedback } from "./Feedback";
import {
  clockTime,
  field,
  ml,
  portions,
  preferences,
  reminderText,
  scheduleHint,
  settingsPath,
  shift,
  waterPath,
  waterStats,
  type Water,
} from "../api/water";

export function WaterCard() {
  const [now, tick] = useState(() => new Date());
  const [past, pick] = useState("");
  const [open, expand] = useState(false);
  const [amount, enter] = useState("");
  const [goal, changeGoal] = useState<string>();
  const [hour, changeHour] = useState<string>();
  const [removing, confirm] = useState("");
  useEffect(() => {
    const update = () => tick(new Date());
    const timer = window.setInterval(update, 30000);
    window.addEventListener("focus", update);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", update);
    };
  }, []);
  const current = toInputDate(now);
  const day = past || current;
  const path = waterPath(day);
  const s = useResource(() => apiFetch<Water>(path), path);
  const d = s.data?.day === day ? s.data : undefined;
  const stats = d && waterStats(d, current, now.getHours());
  const disabled = s.saving || s.pending;
  const target = goal ?? String(d?.goal_ml ?? "");
  const start = hour ?? String(d?.reminder_hour ?? "");
  const add = async (text: string, custom = false) => {
    if (
      await s.act(
        () => send(path, "POST", { ml: field(text, 5000) }),
        "Wasser eingetragen.",
      )
    )
      if (custom) enter((current) => (current === text ? "" : current));
  };
  function move(next: string) {
    pick(next === current ? "" : next);
    confirm("");
    enter("");
  }
  return (
    <section className="panel" aria-label="Wasser">
      <div className="row">
        <h2 className="flex items-center gap-2">
          <Droplet aria-hidden className="text-brand-500" />
          Wasser
        </h2>
        <div className="flex items-center gap-2">
          <span className="muted">
            {day === current ? "Heute" : displayDate(day)} · manuell
          </span>
          <button
            aria-label="Wasser aktualisieren"
            disabled={disabled}
            onClick={s.reload}
            className="w-11 grid place-items-center text-slate-400"
          >
            <RefreshCw size={17} />
          </button>
        </div>
      </div>
      <Feedback state={s} />
      {d && stats && (
        <>
          <div className="row">
            <strong className="text-2xl">
              {ml(d.total_ml)}
              {d.goal_ml && (
                <span className="text-base text-slate-400">
                  {" "}
                  / {ml(d.goal_ml)}
                </span>
              )}
            </strong>
            <span className="text-sm text-brand-700">{stats.label}</span>
          </div>
          {!!d.goal_ml && (
            <div
              role="progressbar"
              aria-label="Trinkziel"
              aria-valuenow={Math.round(stats.progress * 100)}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2.5 rounded-full bg-slate-800 overflow-hidden"
            >
              <div
                className="h-full rounded-full bg-brand-500 motion-safe:transition-[width] motion-safe:duration-500"
                style={{ width: 100 * stats.progress + "%" }}
              />
            </div>
          )}
          {stats.reminder && (
            <p role="status" className="text-sm text-brand-700">
              {reminderText}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {portions.map((n) => (
              <button
                type="button"
                className={(n === 250 ? "action" : "secondary") + " grow !px-2"}
                key={n}
                disabled={disabled}
                onClick={() => add(String(n))}
              >
                + {ml(n)}
              </button>
            ))}
            <button
              type="button"
              aria-expanded={open}
              className="flex grow items-center justify-center gap-2 text-sm font-bold"
              disabled={disabled}
              onClick={() => {
                expand(!open);
                if (open) move(current);
              }}
            >
              {open ? "Details schließen" : "Trinkverlauf & Ziel"}
              <ChevronDown size={16} className={open ? "rotate-180" : ""} />
            </button>
          </div>
          {open && (
            <div className="grid gap-6 border-t border-slate-800 pt-4 md:grid-cols-2">
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  <button
                    className="secondary"
                    disabled={disabled}
                    onClick={() => move(shift(day, -1))}
                  >
                    Vortag
                  </button>
                  <button
                    className="secondary"
                    disabled={disabled || day >= current}
                    onClick={() => move(shift(day, 1))}
                  >
                    Folgetag
                  </button>
                  {day !== current && (
                    <button
                      className="secondary"
                      onClick={() => move(current)}
                      disabled={disabled}
                    >
                      Heute
                    </button>
                  )}
                </div>
                <form
                  className="flex flex-wrap items-end gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void add(amount, true);
                  }}
                >
                  <label className="muted grow">
                    Eigene Menge (ml)
                    <input
                      required
                      type="number"
                      min={1}
                      max={5000}
                      inputMode="numeric"
                      className="field"
                      value={amount}
                      onChange={(e) => enter(e.target.value)}
                    />
                  </label>
                  <button disabled={disabled} className="action">
                    Wasser eintragen
                  </button>
                </form>
                <h3 className="font-bold">Einträge · {displayDate(day)}</h3>
                {!d.entries.length && (
                  <p className="muted">Noch keine Einträge.</p>
                )}
                {d.entries.map((e) => (
                  <div key={e.id} className="row text-sm">
                    <span>
                      {ml(e.ml)} · erfasst um {clockTime(e.created_at)}
                    </span>
                    {removing === e.id ? (
                      <>
                        <button
                          className="danger"
                          disabled={disabled}
                          onClick={() =>
                            s.act(
                              () => send(path + "/" + e.id, "DELETE"),
                              "Eintrag gelöscht.",
                            )
                          }
                        >
                          Löschen bestätigen
                        </button>
                        <button onClick={() => confirm("")}>Abbrechen</button>
                      </>
                    ) : (
                      <button
                        className="danger"
                        disabled={disabled}
                        onClick={() => confirm(e.id)}
                      >
                        Entfernen
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <div className="space-y-3">
                <h3 className="font-bold">Letzte sieben Tage</h3>
                <p className="muted">{stats.summary}</p>
                {stats.week.map(([iso, v]) => (
                  <div key={iso} className="flex items-center gap-2 text-xs">
                    <span>{displayDate(iso)}</span>
                    <div className="h-2 grow rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-brand-500"
                        style={{ width: (100 * v) / stats.peak + "%" }}
                      />
                    </div>
                    <b className="w-16 text-right">{ml(v)}</b>
                  </div>
                ))}
                <form
                  className="space-y-3 border-t border-slate-800 pt-4"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (
                      await s.act(
                        () =>
                          send(settingsPath, "PUT", preferences(target, start)),
                        "Einstellungen gespeichert.",
                      )
                    ) {
                      changeGoal(undefined);
                      changeHour(undefined);
                    }
                  }}
                >
                  <label className="muted">
                    Trinkziel pro Tag (ml)
                    <input
                      className="field"
                      inputMode="numeric"
                      type="number"
                      min={1}
                      max={10000}
                      disabled={disabled}
                      value={target}
                      onChange={(e) => changeGoal(e.target.value)}
                    />
                  </label>
                  <label className="muted">
                    Erinnerung ab (0–23 Uhr)
                    <input
                      className="field"
                      inputMode="numeric"
                      type="number"
                      min={0}
                      max={23}
                      disabled={disabled}
                      value={start}
                      onChange={(e) => changeHour(e.target.value)}
                    />
                  </label>
                  <p className="muted">{scheduleHint}</p>
                  <button className="action" disabled={disabled}>
                    Trinkziel speichern
                  </button>
                </form>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
