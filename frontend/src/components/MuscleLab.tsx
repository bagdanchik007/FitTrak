import { recovery } from "../api/muscles";
import { lazy, Suspense, useState } from "react";
import { Link } from "react-router-dom";
import { useResource } from "../hooks/useResource";
import { apiFetch } from "../api/client";
import { de, fetchExercises } from "../api/exercises";
import { band, names, recommend, type Report } from "../api/load";
import { useLanguage } from "./Language";
import { Feedback } from "./Feedback";
export const Viewer = lazy(() => import("../anatomy/Viewer"));
export function MuscleLab({ days }: { days?: string }) {
  const { t } = useLanguage();
  const [open, toggle] = useState(false);
  return (
    <section className="panel my-4">
      <button
        className="secondary w-full"
        aria-expanded={open}
        onClick={() => toggle(!open)}
      >
        {open ? "−" : "+"} 3D · {t("Belastung & Erholung")}
      </button>
      {open && <Results days={days} />}
    </section>
  );
}
export function Results({ days }: { days?: string }) {
  const { t, lang } = useLanguage();
  const [filterPeriod, range] = useState("30"),
    [selected, select] = useState(""),
    [gear, filter] = useState(""),
    [offset, next] = useState(0);
  const catalog = useResource(async () =>
    Promise.all([
      fetchExercises(),
      apiFetch<{ exercise_id: string }[]>("/favorites"),
    ]),
  );
  const period = days ?? filterPeriod;
  const state = useResource(
    () => apiFetch<Report>("/progress/muscle-load?days=" + period),
    period,
  );
  const report = state.data,
    rows = report?.muscles ?? [];
  const current =
    rows.find((m) => m.group === selected) ??
    [...rows].sort((a, b) => b.score - a.score)[0];
  const info =
    current && report
      ? recovery(current, report.as_of, report.period, lang, t)
      : null;
  const all = catalog.data?.[0] ?? [];
  const choices = current
    ? recommend(
        all,
        current,
        new Set(catalog.data?.[1].map((f) => f.exercise_id)),
        gear,
      )
    : [];
  const fmt = (v: number | null) =>
    v == null ? "—" : v.toLocaleString(lang, { maximumFractionDigits: 1 });
  function choose(g: string) {
    select(g);
    next(0);
  }
  return (
    <div className="space-y-4 mt-4">
      {!days && (
        <div className="row">
          {["7", "30", "90", "365", "all"].map((p) => (
            <button
              key={p}
              aria-pressed={p === period}
              className={p === period ? "action" : "secondary"}
              onClick={() => {
                range(p);
                next(0);
              }}
            >
              {p === "all" ? t("Gesamtzeitraum") : p + " " + t("Tage")}
            </button>
          ))}
        </div>
      )}
      <Feedback state={state} />
      {current && (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="min-w-0">
            <Suspense fallback={t("Wird geladen …")}>
              <Viewer
                t={t}
                active={selected}
                colors={Object.fromEntries(
                  rows.map((m) => [m.group, band(m.score)[0]]),
                )}
                onSelect={choose}
              />
            </Suspense>
            <details className="my-2">
              <summary className="py-3 cursor-pointer text-brand-700 font-semibold">
                {t("Muskelgruppe auswählen")}
              </summary>{" "}
              <div className="row mt-3">
                {rows.map((m) => (
                  <button
                    key={m.group}
                    className={selected === m.group ? "action" : "secondary"}
                    aria-pressed={selected === m.group}
                    onClick={() => choose(selected === m.group ? "" : m.group)}
                  >
                    <span aria-hidden style={{ color: band(m.score)[0] }}>
                      ●{" "}
                    </span>
                    {t(names[m.group])} {m.score}
                  </button>
                ))}
              </div>
            </details>{" "}
          </div>
          <div className="space-y-4 min-w-0">
            <h2>
              {t(names[current.group])} · {t("Muskelbelastung")}
            </h2>
            <div className="flex items-center justify-between">
              <strong className="text-3xl tabular-nums">
                {current.score} / 100
              </strong>
              <span>{t(band(current.score)[1])}</span>
            </div>
            <div className="h-2 bg-zinc-700 rounded-full">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: current.score + "%",
                  backgroundColor: band(current.score)[0],
                }}
              />
            </div>
            <p className="muted">
              {t(
                "Belastungsschätzung, keine Messung von Wachstum oder Erholung.",
              )}
            </p>
            {info && (
              <article
                className="my-3 rounded-2xl border border-orange-500/30 bg-orange-500/5 p-4 space-y-2"
                aria-live="polite"
              >
                <div className="flex flex-wrap justify-between gap-2">
                  <strong>
                    {t(names[current.group])} · {t("Erholung")}
                  </strong>
                  <span className="text-brand-700">{info.rest}</span>
                </div>
                <p className="muted">
                  {t("Pause in Kalendertagen, kein Messwert für Erholung.")}
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <b className="block text-xl">{info.count}</b>
                    {t("Trainingstage")}
                  </div>
                  <div>
                    <b className="block text-xl">{info.weekly}</b>
                    {t("Ø Tage pro Woche")}
                  </div>
                </div>
                {!!info.week.length && (
                  <>
                    <h3 className="text-sm">{t("Sätze der letzten 7 Tage")}</h3>
                    <ol className="grid grid-cols-7 gap-1">
                      {info.week.map((d, i) => (
                        <li
                          key={i}
                          className={
                            "rounded-lg py-2 text-center " +
                            (d.sets
                              ? "bg-brand-500/15 text-brand-700"
                              : "bg-zinc-500/10")
                          }
                        >
                          <span className="block text-xs">{d.label}</span>
                          <b>{d.sets}</b>
                        </li>
                      ))}
                    </ol>
                  </>
                )}
              </article>
            )}
            <dl className="grid grid-cols-2 gap-3">
              {[
                ["Trainingsvolumen", fmt(current.volume) + " kg"],
                ["Sätze", current.sets],
                ["Wiederholungen", current.reps],
                ["Übungen", current.exercises.length],
                ["Trainings", current.sessions],
                [
                  "Zuletzt",
                  current.last
                    ? new Date(current.last + "T12:00:00").toLocaleDateString(
                        lang,
                      )
                    : "—",
                ],
                ["Relative Last", fmt(current.relative_intensity) + " %"],
              ].map(([k, v]) => (
                <div key={k} className="border-b border-zinc-500/30 py-2">
                  <dt className="muted">{t(String(k))}</dt>
                  <dd className="font-bold">{v}</dd>
                </div>
              ))}
            </dl>
            <p>
              {t("Ohne Gewichtsangabe")} · {current.unweighted_sets} /{" "}
              {current.sets}
            </p>
            {!!report?.unmapped_sets && (
              <p>
                {t("Ohne Zuordnung")} · {report.unmapped_sets}
              </p>
            )}
            {current.exercises.map((e) => (
              <p key={e.id}>
                {t(de(all.find((x) => x.id === e.id)?.name))} · Ø{" "}
                {fmt(e.average_kg)} kg · Max. {fmt(e.highest_kg)} kg
              </p>
            ))}
            <h3>{t("Passende Übungen")}</h3>
            <Feedback state={catalog} />
            <select
              aria-label={t("Ausrüstung")}
              value={gear}
              onChange={(e) => {
                filter(e.target.value);
                next(0);
              }}
            >
              <option value="">{t("Alle")}</option>
              {[...new Set(all.map((x) => x.equipment).filter(Boolean))].map(
                (k) => (
                  <option key={k} value={k!}>
                    {t(de(k))}
                  </option>
                ),
              )}
            </select>
            {choices.slice(offset, offset + 3).map((x) => (
              <Link
                className="block rounded-xl border border-zinc-500/40 p-3"
                key={x.id}
                to={"/exercises?exercise=" + encodeURIComponent(x.id)}
              >
                {x.guide?.image && (
                  <img
                    src={x.guide.image}
                    alt=""
                    className="w-16 h-16 object-contain float-right"
                  />
                )}
                <strong className="text-brand-500">{t(de(x.name))} →</strong>
                <p className="muted">
                  {t(
                    x.muscles?.primary.includes(current.group)
                      ? "Hauptmuskel"
                      : "Nebenmuskel",
                  )}{" "}
                  · {t(de(x.equipment))} · {t(x.guide?.level)}
                </p>
                <p>{x.guide ? t(x.description) : x.description}</p>
                <p className="muted">
                  {[x.muscles?.primary, x.muscles?.secondary]
                    .map((group) =>
                      group?.map((key) => t(names[key])).join(", "),
                    )
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {x.guide?.steps && (
                  <ol className="list-decimal pl-5 text-sm">
                    {x.guide.steps.map((v, i) => (
                      <li key={i}>{t(v)}</li>
                    ))}
                  </ol>
                )}
              </Link>
            ))}
            {choices.length > 3 && (
              <button
                className="secondary"
                onClick={() =>
                  next(offset + 3 < choices.length ? offset + 3 : 0)
                }
              >
                {t("Weitere Übungen")}
              </button>
            )}
            {catalog.data && !choices.length && (
              <Link to="/exercises">
                {t("Keine passenden Alternativen.")} ·{" "}
                {t("Übungskatalog öffnen")}
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
