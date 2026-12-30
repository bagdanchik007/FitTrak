import { downloadWorkoutsCsv } from "../api/exportWorkouts";
import { useLanguage } from "./Language";
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import type { Workout } from "../types/api";
import { apiFetch } from "../api/client";
import { formatMmss } from "../lib/formatMmss";
import { fetchRestSuggestion, restClock, type SetValues } from "../api/rest";
import { type Exercise, de } from "../api/exercises";
import { useResource, send } from "../hooks/useResource";
import { displayDate } from "../lib/dates";
import { formatKg } from "../lib/format";
import { ErrorBanner } from "./ErrorBanner";

export function SetHint({ sets }: { sets: (SetValues & { id: string })[] }) {
  const { t: tr } = useLanguage();

  const [selected, select] = useState(-1);
  const index =
    selected < 0 || selected >= sets.length ? sets.length - 1 : selected;
  const [hint, set] = useState("");
  const [seconds, suggest] = useState<number | null>(null);
  const [clock] = useState(() => restClock());
  const left = useSyncExternalStore(clock.subscribe, clock.snapshot);
  const { kg, reps, rpe } = sets[index];
  useEffect(() => {
    let live = true;
    set("");
    suggest(null);
    if (+reps < 1 || +kg < 0 || +rpe > 10 || +rpe < 0) return;
    const t = setTimeout(async () => {
      try {
        const query = "reps=" + Number(reps) + "&weight_kg=" + Number(kg);
        const [volume, pause, intensity] = await Promise.all([
          apiFetch<{ volume_kg: number }>("/meta/set-volume?" + query),
          fetchRestSuggestion(apiFetch, { kg, reps, rpe }),
          rpe
            ? apiFetch<{ zone: string }>(
                "/meta/intensity-zone?rpe=" + Number(rpe),
              ).catch(() => null)
            : null,
        ]);
        const zones: Record<string, string> = {
          easy: "leicht",
          moderate: "mittel",
          hard: "hoch",
          maximal: "maximal",
        };
        const zone = intensity && zones[intensity.zone];
        if (!live || !pause) return;
        suggest(pause);
        set(
          (kg ? formatKg(volume.volume_kg) + " Volumen · " : "") +
            "Pausenvorschlag " +
            pause +
            " s (" +
            (rpe ? "nach Belastung" : "nach Wiederholungen und Gewicht") +
            ")" +
            (zone ? " · Belastung " + zone : ""),
        );
      } catch {
        if (live) set("Pausenvorschlag nicht verfügbar.");
      }
    }, 450);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [kg, reps, rpe]);
  return (
    <section className="panel" aria-label={tr("Satzpause")}>
      <div className="row">
        <h3 className="font-bold">{tr("Satzpause")}</h3>
        <select
          aria-label={tr("Satz für die Pause")}
          className="bg-slate-950 p-2"
          value={selected >= sets.length ? -1 : selected}
          onChange={(e) => select(Number(e.target.value))}
        >
          <option value={-1}>{tr("Letzter Satz")}</option>
          {sets.map((_, i) => (
            <option key={i} value={i}>
              {tr("Satz")} {i + 1}
            </option>
          ))}
        </select>
      </div>
      <p className="muted" role="status">
        {tr(hint) || tr("Wiederholungen für einen Pausenvorschlag eintragen.")}
      </p>
      {left === null ? (
        <div className="flex flex-wrap gap-2">
          {seconds && (
            <button
              type="button"
              className="action"
              onClick={() => clock.start(seconds)}
            >
              {tr("Vorschlag starten")}
            </button>
          )}
          {[60, 90, 120].map((n) => (
            <button
              type="button"
              className="secondary"
              key={n}
              onClick={() => clock.start(n)}
            >
              {n} s
            </button>
          ))}
        </div>
      ) : (
        <div className="row">
          {left ? (
            <strong role="timer" className="text-3xl text-brand-500">
              {formatMmss(left)}
            </strong>
          ) : (
            <strong role="status">{tr("Pause beendet")}</strong>
          )}
          <button type="button" className="secondary" onClick={clock.extend}>
            {tr("+15 s")}
          </button>
          <button type="button" className="secondary" onClick={clock.stop}>
            {left ? tr("Beenden") : tr("Zurücksetzen")}
          </button>
        </div>
      )}
    </section>
  );
}
type Entry = Workout & {
  notes: string | null;
  sets: {
    id: string;
    set_number: number;
    exercise_id: string;
    reps: number | null;
    weight_kg: number | null;
    rpe: number | null;
    notes: string | null;
  }[];
};
type Stats = {
  completed_sets: number;
  average_rpe: number | null;
  average_working_weight_kg: number | null;
};
function Detail({
  id,
  catalog,
  refresh,
}: {
  id: string;
  catalog: Exercise[];
  refresh: (message: string) => void;
}) {
  const { t: tr, lang } = useLanguage();

  const url = "/workouts/" + id;
  const { data, error, act, saving } = useResource(
    () =>
      Promise.all([apiFetch<Entry>(url), apiFetch<Stats>(url + "/metrics")]),
    id,
  );
  if (!data)
    return error ? (
      <ErrorBanner message={tr(error)} />
    ) : (
      <p>{tr("Details werden geladen …")}</p>
    );
  const [w, m] = data;
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (
      await act(
        () =>
          send(url, "PATCH", {
            title: f.get("title"),
            performed_at: f.get("date"),
            notes: f.get("notes"),
            duration_minutes: f.get("minutes")
              ? Number(f.get("minutes"))
              : null,
          }),
        "Gespeichert",
      )
    )
      refresh("Training aktualisiert.");
  }
  return (
    <div className="space-y-4 pb-4">
      <p className="muted">
        {m.completed_sets} {tr("absolvierte Sätze · Ø Last")}{" "}
        {formatKg(m.average_working_weight_kg)} {tr("· Ø Belastung")}{" "}
        {m.average_rpe?.toLocaleString(lang) ?? "–"} / 10
      </p>
      <ol className="divide-y divide-slate-800">
        {[...w.sets]
          .sort((a, b) => a.set_number - b.set_number)
          .map((s) => (
            <li className="row py-2 text-sm" key={s.id}>
              <span>
                {s.set_number}.{" "}
                {de(catalog.find((c) => c.id === s.exercise_id)?.name)}
              </span>
              <span>
                {s.reps ?? "–"} {tr("Wdh.")}{" "}
                {s.weight_kg != null && " · " + formatKg(s.weight_kg)}{" "}
                {s.rpe && " " + tr("· Belastung") + " " + s.rpe}
              </span>
              {s.notes && <p>{s.notes}</p>}
            </li>
          ))}
      </ol>
      {!w.sets.length && <p>{tr("Keine einzelnen Sätze erfasst.")}</p>}
      {w.notes && <p>{w.notes}</p>}
      <details>
        <summary className="cursor-pointer text-brand-700">
          {tr("Training bearbeiten")}
        </summary>
        <form onSubmit={save} className="space-y-3">
          <label>
            {tr("Titel")}
            <input
              name="title"
              defaultValue={w.title}
              maxLength={150}
              required
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label>
              {tr("Datum")}
              <input
                name="date"
                type="date"
                defaultValue={w.performed_at}
                required
              />
            </label>
            <label>
              {tr("Dauer (Minuten)")}
              <input
                name="minutes"
                type="number"
                min={0}
                max={600}
                defaultValue={w.duration_minutes ?? ""}
              />
            </label>
          </div>
          <label>
            {tr("Notizen")}
            <textarea
              name="notes"
              className="field"
              defaultValue={w.notes ?? ""}
            />
          </label>
          <div className="row">
            <button disabled={saving} className="action">
              {tr("Änderungen speichern")}
            </button>
            <button
              type="button"
              className="danger"
              disabled={saving}
              onClick={async () => {
                if (confirm(tr("Training aus dem Verlauf entfernen?")))
                  try {
                    await send(url, "DELETE");
                    refresh("Training entfernt.");
                  } catch {
                    refresh("Entfernen fehlgeschlagen.");
                  }
              }}
            >
              {tr("Training löschen")}
            </button>
          </div>
        </form>
      </details>
      <ErrorBanner message={tr(error)} />
    </div>
  );
}
export function History({ catalog }: { catalog: Exercise[] }) {
  const { t: tr } = useLanguage();

  const [exporting, setExporting] = useState(false);
  const [exportError, setError] = useState<string | null>(null);
  async function onExport() {
    setError(null);
    setExporting(true);
    try {
      await downloadWorkoutsCsv();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export fehlgeschlagen");
    } finally {
      setExporting(false);
    }
  }

  const [query, filter] = useState("");
  const [skip, page] = useState(0);
  const [id, open] = useState("");
  const [notice, notify] = useState("");
  const { data, error, pending, reload } = useResource(
    () =>
      Promise.all([
        apiFetch<Workout[]>("/workouts?limit=11&skip=" + skip + "&" + query),
        apiFetch<{ count: number }>("/workouts/count"),
      ]),
    query + ":" + skip,
  );
  function go(n: number) {
    page(n);
    open("");
    notify("");
  }
  return (
    <section className="fitness panel">
      <h2>
        {tr("Trainingsverlauf")}{" "}
        {data && "· " + data[1].count + (" " + tr("insgesamt") + "")}
      </h2>
      <details>
        <summary className="cursor-pointer font-semibold text-sm text-brand-700 py-3">
          {tr("Trainings suchen")} · {tr("Filtern")}
          {query ? " ●" : ""}
        </summary>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const params = new URLSearchParams();
            new FormData(e.currentTarget).forEach((v, k) => {
              if (v) params.set(k, String(v));
            });
            filter(params.toString());
            go(0);
          }}
        >
          <label>
            {tr("Trainings suchen")}
            <input type="search" name="search" placeholder={tr("Titel")} />
          </label>
          <div className="grid gap-2 sm:grid-cols-3 sm:items-end">
            <label>
              {tr("Von")}
              <input type="date" name="from_date" />
            </label>
            <label>
              {tr("Bis")}
              <input type="date" name="to_date" />
            </label>
            <button className="secondary">{tr("Filtern")}</button>
          </div>
        </form>
      </details>
      <ErrorBanner message={tr(error)} />
      <p role="status">{pending ? tr("Verlauf wird geladen …") : tr(notice)}</p>
      {data && !data[0].length && <p>{tr("Keine Trainings gefunden.")}</p>}
      {data?.[0].slice(0, 10).map((w) => (
        <article key={w.id} className="border-t border-slate-800">
          <button
            className="row w-full py-3 text-left"
            aria-expanded={id === w.id}
            onClick={() => open(id === w.id ? "" : w.id)}
          >
            <span>
              <strong>{w.title}</strong>
              <span className="muted">
                {displayDate(w.performed_at)}{" "}
                {w.duration_minutes != null &&
                  " · " + w.duration_minutes + " min"}
              </span>
            </span>
            <span className="text-brand-700">
              {formatKg(w.total_volume_kg)} {id === w.id ? "−" : "+"}
            </span>
          </button>
          {id === w.id && (
            <Detail
              id={id}
              catalog={catalog}
              refresh={(msg) => {
                open("");
                notify(msg);
                reload();
              }}
            />
          )}
        </article>
      ))}
      {data && (skip > 0 || data[0].length > 10) && (
        <div className="row">
          <button
            className="secondary"
            disabled={!skip}
            onClick={() => go(skip - 10)}
          >
            {tr("Zurück")}
          </button>
          <span>
            {tr("Seite")} {skip / 10 + 1}
          </span>
          <button
            className="secondary"
            disabled={data[0].length <= 10}
            onClick={() => go(skip + 10)}
          >
            {tr("Weiter")}
          </button>
        </div>
      )}
      <button
        type="button"
        className="secondary"
        onClick={onExport}
        disabled={exporting}
      >
        {exporting ? tr("Export läuft …") : tr("CSV exportieren")}
      </button>
      {exportError && (
        <ErrorBanner
          message={tr(exportError)}
          onDismiss={() => setError(null)}
        />
      )}
    </section>
  );
}
