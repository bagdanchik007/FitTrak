import { MuscleLab } from "../components/MuscleLab";
import { useLanguage } from "../components/Language";
import type { MuscleReport } from "../api/muscles";
import { MuscleOverview } from "../components/MuscleOverview";
import { fetchVolumeSummary } from "../api/statsMeta";
import { useResource } from "../hooks/useResource";
import { send } from "../hooks/useResource";
import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { apiFetch } from "../api/client";
import { de } from "../api/exercises";
import { displayDate } from "../lib/dates";
import { formatKg } from "../lib/format";
import { isAuthenticated } from "../lib/auth";
import { ErrorBanner } from "../components/ErrorBanner";

type Series = Record<string, number>;
type Analysis = MuscleReport & {
  interval: number;
  volume: Series;
  strength: { name: string; id: string; estimated: Series; reps: Series }[];
};
type RecordEntry = {
  exercise_id: string;
  exercise_name: string;
  max_weight_kg: number | null;
  max_reps: number;
  estimated_1rm: number | null;
};
function PeriodStats({ values }: { values: Series }) {
  const { t: tr } = useLanguage();

  const s = useResource(
    () => fetchVolumeSummary(Object.values(values)),
    JSON.stringify(values),
  );
  if (s.error)
    return (
      <p className="muted">{tr("Vergleich der Abschnitte nicht verfügbar.")}</p>
    );
  return s.data ? (
    <p className="text-sm text-brand-500">
      {tr("Pro Abschnitt inklusive Pausen · Mittelwert")} {formatKg(s.data.avg)}{" "}
      {tr("· Höchster Wert")} {formatKg(s.data.max)}
    </p>
  ) : (
    <p role="status">{tr("Mittelwert wird berechnet …")}</p>
  );
}
function Bars({ values, unit }: { values: Series; unit: string }) {
  const { lang } = useLanguage();

  const max = Math.max(1, ...Object.values(values));
  return (
    <ul className="space-y-2 max-h-80 overflow-y-auto">
      {Object.entries(values).map(([day, v]) => (
        <li key={day} className="flex items-center gap-3 text-xs tabular-nums">
          <span className="w-20">{displayDate(day)}</span>
          <div className="h-3 flex-1 rounded bg-slate-800">
            <div
              className="h-full rounded bg-brand-500"
              style={{ width: (v / max) * 100 + "%" }}
            />
          </div>
          <span className="w-24 text-right">
            {v.toLocaleString(lang)} {unit}
          </span>
        </li>
      ))}
    </ul>
  );
}
function RecordCheck({ record: r }: { record: RecordEntry }) {
  const { t: tr } = useLanguage();

  const [result, show] = useState("");
  const [busy, wait] = useState(false);
  return (
    <details>
      <summary className="py-3 text-sm text-brand-500">
        {tr("Gewichtsrekord prüfen")}
      </summary>
      <form
        className="space-y-3"
        onChange={() => show("")}
        onSubmit={async (e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          wait(true);
          try {
            const check = await send<{
              is_personal_record: boolean;
              candidate_kg: number;
              margin_kg: number | null;
            }>("/progress/personal-record/check", "POST", {
              exercise_name: r.exercise_name,
              weight_kg: Number(form.get("kg")),
              reps: Number(form.get("reps")),
              previous_best_kg: r.max_weight_kg,
            });
            show(
              formatKg(check.candidate_kg) +
                (check.is_personal_record
                  ? tr(" wäre ein neuer Rekord") +
                    (check.margin_kg != null
                      ? " (+" + formatKg(check.margin_kg) + ")"
                      : "")
                  : tr(" übertrifft deinen Rekord nicht.")),
            );
          } catch {
            show("Prüfung fehlgeschlagen. Prüfe Gewicht und Wiederholungen.");
          } finally {
            wait(false);
          }
        }}
      >
        <p className="muted">
          {tr("Vorschau ohne Speichern. Verglichen wird nur das Gewicht.")}
        </p>
        <div className="fields">
          <label>
            {tr("Gewicht (kg)")}
            <input required type="number" step=".01" min=".01" name="kg" />
          </label>
          <label>
            {tr("Wiederholungen")}
            <input
              required
              type="number"
              min="1"
              defaultValue="1"
              name="reps"
            />
          </label>
        </div>
        <button className="secondary" disabled={busy}>
          {busy ? tr("Wird geprüft …") : tr("Vergleichen")}
        </button>
        <p role="status">{tr(result)}</p>
      </form>
    </details>
  );
}
export function Progress() {
  const { t: tr } = useLanguage();

  const [days, range] = useState("30");
  const [data, set] = useState<Analysis>();
  const [records, save] = useState<RecordEntry[]>([]);
  const [id, choose] = useState("");
  const [error, fail] = useState("");
  useEffect(() => {
    if (!isAuthenticated()) return;
    let live = true;
    set(undefined);
    fail("");
    Promise.all([
      apiFetch<Analysis>("/progress/analysis?days=" + days),
      apiFetch<RecordEntry[]>("/progress/personal-records"),
    ])
      .then(([a, r]) => {
        if (live) {
          set(a);
          save(r);
        }
      })
      .catch(() => {
        if (live) fail("Auswertung konnte nicht geladen werden.");
      });
    return () => {
      live = false;
    };
  }, [days]);
  if (!isAuthenticated()) return <Navigate to="/login" />;
  const ex = data?.strength.find((x) => x.id === id) ?? data?.strength[0];
  const weighted = ex && Object.keys(ex.estimated).length > 0;
  return (
    <div className="fitness">
      <div className="flex flex-wrap justify-between gap-3">
        <h1>{tr("Kraft & Muskelgruppen")}</h1>
        <label>
          {tr("Zeitraum")}
          <select value={days} onChange={(e) => range(e.target.value)}>
            {[7, 30, 90, 365].map((n) => (
              <option key={n} value={n}>
                {n} {tr("Tage")}
              </option>
            ))}
          </select>
        </label>
      </div>
      <ErrorBanner message={tr(error)} />
      {!data && !error && <p>{tr("Auswertung wird geladen …")}</p>}
      <MuscleLab />
      {data && <MuscleOverview days={Number(days)} report={data} />}
      {data &&
        (!ex ? (
          <section className="panel">
            {tr("Keine Sätze mit Wiederholungen in diesem Zeitraum.")}{" "}
            <Link className="text-brand-700" to="/workouts">
              {tr("Training erfassen")}
            </Link>
          </section>
        ) : (
          <>
            <section className="panel">
              <h2>{tr("Trainingsvolumen")}</h2>
              <p className="muted">
                {tr(
                  "Gewicht × Wiederholungen ab dem angezeigten Datum, jeweils",
                )}{" "}
                {data.interval === 1
                  ? tr("ein Tag")
                  : data.interval + (" " + tr("Tage") + "")}
                {tr(
                  ". Der letzte Abschnitt endet heute. Sätze ohne Gewicht zählen mit 0 kg.",
                )}
              </p>
              <PeriodStats values={data.volume} />
              <Bars values={data.volume} unit="kg" />
            </section>
            <section className="panel">
              <h2>{tr("Kraftentwicklung")}</h2>
              <label>
                {tr("Übung")}
                <select value={ex.id} onChange={(e) => choose(e.target.value)}>
                  {data.strength.map((e) => (
                    <option value={e.id} key={e.id}>
                      {tr(de(e.name))}
                    </option>
                  ))}
                </select>
              </label>
              <p className="muted">
                {weighted
                  ? tr(
                      "Geschätztes Maximalgewicht für eine Wiederholung pro Trainingstag mit Gewichtsangabe (Epley).",
                    )
                  : tr(
                      "Höchste Wiederholungszahl in einem Satz am jeweiligen Tag.",
                    )}
              </p>
              <Bars
                values={weighted ? ex.estimated : ex.reps}
                unit={weighted ? "kg" : "Wdh."}
              />
            </section>
          </>
        ))}
      {data && !!records.length && (
        <section className="panel">
          <h2>{tr("Persönliche Bestleistungen · gesamte Zeit")}</h2>
          <p className="muted">
            {tr("Gewicht und Wiederholungen sind unabhängige Bestwerte.")}
          </p>
          {records.map((r) => (
            <div key={r.exercise_id} className="border-t border-slate-800 pt-3">
              <strong>{tr(de(r.exercise_name))}</strong>
              <p>
                {r.max_reps} {tr("Wdh.")}{" "}
                {r.max_weight_kg != null && (
                  <>
                    {" "}
                    · {formatKg(r.max_weight_kg)} {tr("· geschätztes Maximum")}{" "}
                    {formatKg(r.estimated_1rm)}
                  </>
                )}
              </p>
              <RecordCheck record={r} />
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
