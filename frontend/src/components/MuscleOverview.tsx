import { useState } from "react";
import { Activity } from "lucide-react";
import { de } from "../api/exercises";
import {
  overview,
  explanation,
  regionLabel,
  restLabel,
  hitRegion,
  type MuscleReport,
} from "../api/muscles";
import { formatKg } from "../lib/format";
import { displayDate } from "../lib/dates";

export function MuscleOverview({ report }: { report: MuscleReport }) {
  const [selected, select] = useState("");
  const {
    key,
    groups,
    byGroup,
    muscle: m,
    image,
    last,
    week,
  } = overview(report, selected);
  return (
    <section className="panel" aria-label="Muskelübersicht">
      <div className="row">
        <h2 className="flex items-center gap-2">
          <Activity className="text-brand-500" aria-hidden />
          Belastung & Erholung
        </h2>
        {report.as_of && (
          <span className="muted">Stand {displayDate(report.as_of)}</span>
        )}
      </div>
      <p className="muted">
        Wähle eine Muskelgruppe im Bild oder in der Liste. Orange zeigt deine
        Auswahl.
      </p>
      <div className="grid gap-4 md:grid-cols-2 md:items-center">
        <div>
          {image && (
            <img
              className="mx-auto w-full max-w-[480px] cursor-pointer rounded-2xl"
              width={480}
              height={260}
              src={image}
              alt={"Vorder- und Rückseite · " + regionLabel(key, de)}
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
            aria-label="Muskelgruppe auswählen"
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
                {regionLabel(group, de)}
                <span className="block text-xs font-normal text-slate-400">
                  {restLabel(byGroup.get(group))}
                </span>
              </button>
            ))}
          </div>
        </div>
        <article
          className="space-y-4 rounded-2xl bg-slate-950 p-4"
          aria-live="polite"
        >
          <h3 className="text-2xl font-extrabold">{regionLabel(key, de)}</h3>
          {m ? (
            <>
              <div>
                <strong className="text-brand-700">{restLabel(m)}</strong>
                {last && (
                  <p className="muted">Letzte Einheit am {displayDate(last)}</p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3 border-y border-slate-800 py-3">
                <div>
                  <span className="muted">Sätze</span>
                  <strong className="text-xl">{m.sets}</strong>
                </div>
                <div>
                  <span className="muted">Volumen</span>
                  <strong className="text-xl">{formatKg(m.volume)}</strong>
                </div>
              </div>
              {!!week.length && (
                <div>
                  <h4 className="mb-2 text-sm font-semibold">
                    Sätze der letzten 7 Tage
                  </h4>
                  <ol className="grid grid-cols-7 gap-1">
                    {week.map((d) => (
                      <li
                        key={d.iso}
                        title={displayDate(d.iso)}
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
                <span className="muted">Übungen im Zeitraum</span>
                {m.exercises.map(de).join(", ")}
              </p>
            </>
          ) : (
            <p className="muted">
              Für diese Gruppe fehlen im Zeitraum Daten zur Erholung.
            </p>
          )}
          <p className="muted">{explanation}</p>
        </article>
      </div>
    </section>
  );
}
