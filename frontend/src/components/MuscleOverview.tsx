import { useLanguage } from "./Language";
import { useState } from "react";
import { Activity } from "lucide-react";
import { de } from "../api/exercises";
import {
  overview,
  frequency,
  regionLabel,
  restLabel,
  hitRegion,
  type MuscleReport,
} from "../api/muscles";

export function MuscleOverview({
  report,
  days,
}: {
  report: MuscleReport;
  days: number;
}) {
  const { t: tr, lang } = useLanguage();

  const [selected, select] = useState("");
  const {
    key,
    groups,
    byGroup,
    muscle: m,
    image,
    last,
    week,
  } = overview(report, selected, lang);
  const number = new Intl.NumberFormat(lang, { maximumFractionDigits: 2 });
  const display = (iso: string) =>
    new Intl.DateTimeFormat(lang, {
      dateStyle: "medium",
      timeZone: "UTC",
    }).format(new Date(iso + "T00:00:00Z"));
  const stats = frequency(m, report.as_of, days);
  const count = (group: string) =>
    frequency(byGroup.get(group), report.as_of, days)?.active;
  const peak = Math.max(1, ...groups.map((g) => count(g) ?? 0));
  return (
    <section className="panel" aria-label={tr("Muskelübersicht")}>
      <div className="row">
        <h2 className="flex items-center gap-2">
          <Activity className="text-brand-500" aria-hidden />
          {tr("Belastung & Erholung")}
        </h2>
        {report.as_of && (
          <span className="muted">
            {tr("Stand")} {display(report.as_of)}
          </span>
        )}
      </div>
      <p className="muted">
        {tr("Muskelgruppe auswählen")} · {tr("Trainingstage")} / {days}{" "}
        {tr("Tage")} · {tr("Balken im Vergleich zur häufigsten Gruppe.")}
      </p>
      <div className="grid gap-4 md:grid-cols-2 md:items-center">
        <div>
          {image && (
            <img
              className="mx-auto w-full max-w-[480px] cursor-pointer rounded-2xl"
              width={480}
              height={260}
              src={image}
              alt={tr(regionLabel(key, de))}
              onClick={(e) => {
                const box = e.currentTarget.getBoundingClientRect();
                const next = hitRegion(
                  ((e.clientX - box.left) * 480) / box.width,
                  ((e.clientY - box.top) * 260) / box.height,
                );
                if (next) select(next);
              }}
            />
          )}
          <div
            className="mt-2 grid grid-cols-2 gap-2"
            role="group"
            aria-label={tr("Muskelgruppe auswählen")}
          >
            {groups.map((group) => (
              <button
                type="button"
                key={group}
                aria-pressed={key === group}
                onClick={() => select(group)}
                className={
                  "rounded-xl border px-3 py-2 text-left text-sm font-bold " +
                  (key === group
                    ? "border-brand-500 bg-brand-500/10 text-brand-700"
                    : "border-slate-800 bg-slate-950 hover:border-slate-600")
                }
              >
                {tr(regionLabel(group, de))}
                <span className="block text-xs font-bold text-orange-300">
                  {count(group) ?? "–"} / {days}
                </span>
                <span
                  aria-hidden
                  className="my-1.5 block h-1.5 rounded-full bg-neutral-800"
                >
                  <span
                    className="block h-full rounded-full bg-brand-500 transition-all"
                    style={{ width: ((count(group) ?? 0) / peak) * 100 + "%" }}
                  />
                </span>
                <span className="block text-xs font-normal text-slate-400">
                  {restLabel(byGroup.get(group), tr)}
                </span>
              </button>
            ))}
          </div>
        </div>
        <article
          className="space-y-4 rounded-2xl bg-slate-950 p-4"
          aria-live="polite"
        >
          <h3 className="text-2xl font-extrabold">
            {tr(regionLabel(key, de))}
          </h3>
          {stats && (
            <div className="rounded-xl border border-orange-500/30 bg-orange-500/5 p-3">
              <h4 className="text-sm font-bold">{tr("Trainingshäufigkeit")}</h4>
              <div className="my-2 grid grid-cols-2 gap-3">
                <div>
                  <b className="block text-2xl text-orange-400">
                    {stats.active} / {days}
                  </b>
                  {tr("Trainingstage")}
                </div>
                <div>
                  <b className="block text-2xl text-orange-400">
                    {number.format(stats.weekly)}
                  </b>
                  {tr("Ø Tage pro Woche")}
                </div>
              </div>
              <small>
                {tr("Jeder Tag mit mindestens einem Arbeitssatz zählt einmal.")}
              </small>
            </div>
          )}
          {m ? (
            <>
              <div>
                <strong className="text-brand-700">{restLabel(m, tr)}</strong>
                {last && (
                  <p className="muted">
                    {tr("Letzte Einheit am")} {display(last)}
                  </p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3 border-y border-slate-800 py-3">
                <div>
                  <span className="muted">{tr("Sätze")}</span>
                  <strong className="text-xl">{m.sets}</strong>
                </div>
                <div>
                  <span className="muted">{tr("Volumen")}</span>
                  <strong className="text-xl">
                    {number.format(m.volume) + " kg"}
                  </strong>
                </div>
              </div>
              {!!week.length && (
                <div>
                  <h4 className="mb-2 text-sm font-semibold">
                    {tr("Sätze der letzten 7 Tage")}
                  </h4>
                  <ol className="grid grid-cols-7 gap-1">
                    {week.map((d) => (
                      <li
                        key={d.iso}
                        title={display(d.iso)}
                        className={
                          "rounded-lg py-2 text-center text-sm " +
                          (d.sets
                            ? "bg-brand-500/10 text-brand-700"
                            : "bg-slate-900 text-slate-400")
                        }
                      >
                        <time className="block text-xs" dateTime={d.iso}>
                          {d.label}
                        </time>
                        <b>{d.sets}</b>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
              <p className="text-sm">
                <span className="muted">{tr("Übungen im Zeitraum")}</span>
                {m.exercises.map((v) => tr(de(v))).join(", ")}
              </p>
            </>
          ) : (
            <p className="muted">
              {tr("Für diese Gruppe fehlen im Zeitraum Daten zur Erholung.")}
            </p>
          )}
          <p className="muted">
            {tr("Pause in Kalendertagen, kein Messwert für Erholung.")}
          </p>
        </article>
      </div>
    </section>
  );
}
