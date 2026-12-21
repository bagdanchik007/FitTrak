import { useEffect, useState, type FormEvent } from "react";
import type { Workout } from "../types/api";
import { apiFetch } from "../api/client";
import { fetchRestSuggestion } from "../api/rest";
import { type Exercise, de } from "../api/exercises";
import { useResource, send } from "../hooks/useResource";
import { displayDate } from "../lib/dates";
import { formatKg } from "../lib/format";
import { ErrorBanner } from "./ErrorBanner";

export function SetHint({
  value,
}: {
  value: { kg: string; reps: string; rpe: string };
}) {
  const [hint, set] = useState("");
  const { kg, reps, rpe } = value;
  useEffect(() => {
    let live = true;
    set("");
    if (+reps < 1 || +kg < 0 || +rpe > 10 || +rpe < 0) return;
    const t = setTimeout(async () => {
      try {
        const query = "reps=" + Number(reps) + "&weight_kg=" + Number(kg);
        const [volume, pause, intensity] = await Promise.all([
          apiFetch<{ volume_kg: number }>("/meta/set-volume?" + query),
          rpe
            ? fetchRestSuggestion(+rpe).then((r) => r.rest_seconds)
            : apiFetch<{ suggested_rest_seconds: number }>(
                "/workouts/rest-suggestion?" + query,
              ).then((r) => r.suggested_rest_seconds),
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
        if (live)
          set(
            "Letzter Satz · " +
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
    <p className="muted" role="status">
      {hint}
    </p>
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
  const url = "/workouts/" + id;
  const { data, error, act, saving } = useResource(
    () =>
      Promise.all([apiFetch<Entry>(url), apiFetch<Stats>(url + "/metrics")]),
    id,
  );
  if (!data)
    return error ? (
      <ErrorBanner message={error} />
    ) : (
      <p>Details werden geladen …</p>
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
        {m.completed_sets} absolvierte Sätze · Ø Last{" "}
        {formatKg(m.average_working_weight_kg)} · Ø Belastung{" "}
        {m.average_rpe?.toLocaleString("de-DE") ?? "–"} / 10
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
                {s.reps ?? "–"} Wdh.{" "}
                {s.weight_kg != null && " · " + formatKg(s.weight_kg)}{" "}
                {s.rpe && " · Belastung " + s.rpe}
              </span>
              {s.notes && <p>{s.notes}</p>}
            </li>
          ))}
      </ol>
      {!w.sets.length && <p>Keine einzelnen Sätze erfasst.</p>}
      {w.notes && <p>{w.notes}</p>}
      <details>
        <summary className="cursor-pointer text-emerald-300">
          Training bearbeiten
        </summary>
        <form onSubmit={save} className="space-y-3">
          <label>
            Titel
            <input
              name="title"
              defaultValue={w.title}
              maxLength={150}
              required
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label>
              Datum
              <input
                name="date"
                type="date"
                defaultValue={w.performed_at}
                required
              />
            </label>
            <label>
              Dauer (Minuten)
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
            Notizen
            <textarea
              name="notes"
              className="field"
              defaultValue={w.notes ?? ""}
            />
          </label>
          <div className="row">
            <button disabled={saving} className="action">
              Änderungen speichern
            </button>
            <button
              type="button"
              className="danger"
              disabled={saving}
              onClick={async () => {
                if (confirm("Training aus dem Verlauf entfernen?"))
                  try {
                    await send(url, "DELETE");
                    refresh("Training entfernt.");
                  } catch {
                    refresh("Entfernen fehlgeschlagen.");
                  }
              }}
            >
              Training löschen
            </button>
          </div>
        </form>
      </details>
      <ErrorBanner message={error} />
    </div>
  );
}
export function History({ catalog }: { catalog: Exercise[] }) {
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
      <h2>Trainingsverlauf {data && "· " + data[1].count + " insgesamt"}</h2>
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
          Trainings suchen
          <input type="search" name="search" placeholder="Titel" />
        </label>
        <div className="grid gap-2 sm:grid-cols-3 sm:items-end">
          <label>
            Von
            <input type="date" name="from_date" />
          </label>
          <label>
            Bis
            <input type="date" name="to_date" />
          </label>
          <button className="secondary">Filtern</button>
        </div>
      </form>
      <ErrorBanner message={error} />
      <p role="status">{pending ? "Verlauf wird geladen …" : notice}</p>
      {data && !data[0].length && <p>Keine Trainings gefunden.</p>}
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
            <span className="text-emerald-300">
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
            Zurück
          </button>
          <span>Seite {skip / 10 + 1}</span>
          <button
            className="secondary"
            disabled={data[0].length <= 10}
            onClick={() => go(skip + 10)}
          >
            Weiter
          </button>
        </div>
      )}
    </section>
  );
}
