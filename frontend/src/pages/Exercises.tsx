import { useLanguage } from "../components/Language";
import { useState, type FormEvent } from "react";
import { Navigate, Link } from "react-router-dom";
import { apiFetch } from "../api/client";
import {
  fetchExercises,
  type Exercise,
  de,
  seed,
  alternatives,
  equipment,
} from "../api/exercises";
import { isAuthenticated } from "../lib/auth";
import { send, useResource } from "../hooks/useResource";
import { ErrorBanner } from "../components/ErrorBanner";

const fallback = "/exercises/fallback.svg";
const muscles = [
  "legs",
  "back",
  "chest",
  "core",
  "shoulders",
  "triceps",
  "biceps",
];
function Image({ x }: { x: Exercise }) {
  return (
    <img
      className="exercise-image rounded-xl bg-white object-contain w-full h-full"
      loading="lazy"
      src={x.guide?.image || fallback}
      alt={x.guide?.image ? de(x.name) : "Übung ohne Abbildung"}
      onError={(e) => {
        if (e.currentTarget.getAttribute("src") !== fallback)
          e.currentTarget.src = fallback;
      }}
    />
  );
}
async function load() {
  const [all, favorites, count] = await Promise.all([
    fetchExercises(),
    apiFetch<{ exercise_id: string }[]>("/favorites"),
    apiFetch<{ count: number }>("/favorites/count"),
  ]);
  return {
    all,
    stars: new Set(favorites.map((f) => f.exercise_id)),
    count: count.count,
  };
}
export function Exercises() {
  return isAuthenticated() ? <Catalog /> : <Navigate to="/login" replace />;
}
function Catalog() {
  const { t: tr } = useLanguage();

  const { data, act, pending, saving, notice, error, fail, reload } =
    useResource(load);
  const all = data?.all ?? [];
  const [q, query] = useState("");
  const [group, filter] = useState("");
  const [gear, choose] = useState("");
  const [only, toggle] = useState(false);
  const [id, open] = useState("");
  const [name, check] = useState("");
  const matches = useResource(
    async () =>
      name.length >= 3
        ? apiFetch<Exercise[]>(
            "/exercises/search?limit=5&q=" + encodeURIComponent(name),
          )
        : [],
    name,
  );
  const [editing, edit] = useState(false);
  const detail = useResource(
    async () =>
      id
        ? Promise.all([
            apiFetch<Exercise>("/exercises/" + id),
            apiFetch<{ is_favorite: boolean }>("/favorites/exists/" + id),
          ])
        : null,
    id,
  );
  const latest = detail.data?.[0].id === id ? detail.data : null;
  const x = latest?.[0] ?? all.find((e) => e.id === id);
  const groups = [
    ...new Set([
      ...muscles,
      ...(all.map((x) => x.muscle_group).filter(Boolean) as string[]),
    ]),
  ];
  const gears = [
    ...new Set([
      ...Object.keys(equipment),
      ...(all.map((x) => x.equipment).filter(Boolean) as string[]),
    ]),
  ];
  const shown = all
    .filter(
      (x) =>
        (!group || group === x.muscle_group) &&
        (!gear || gear === x.equipment) &&
        (!only || data?.stars.has(x.id)) &&
        [
          de(x.name),
          x.name,
          de(x.muscle_group),
          de(x.equipment),
          x.guide?.secondary,
        ]
          .join(" ")
          .toLowerCase()
          .includes(q.trim().toLowerCase()),
    )
    .sort((a, b) => de(a.name).localeCompare(de(b.name), "de"));
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = {
      name: f.get("name"),
      description: f.get("description"),
      equipment: f.get("equipment"),
      muscle_group: f.get("muscle_group"),
    };
    let key = "";
    if (
      await act(async () => {
        key = (
          await send<Exercise>(
            x ? "/exercises/" + x.id : "/exercises",
            x ? "PATCH" : "POST",
            body,
          )
        ).id;
      }, "Übung gespeichert.")
    ) {
      if (key === id) await detail.reload();
      open(key);
      edit(false);
    }
  }
  function star(item: Exercise) {
    const active =
      item.id === id && latest
        ? latest[1].is_favorite
        : data?.stars.has(item.id);
    return (
      <button
        type="button"
        className="h-11 w-11 shrink-0 text-xl text-amber-300"
        disabled={saving}
        aria-label={de(item.name) + " als Favorit"}
        aria-pressed={!!active}
        onClick={() =>
          act(
            () =>
              active
                ? send("/favorites/" + item.id, "DELETE")
                : send("/favorites", "POST", { exercise_id: item.id }),
            active ? "Favorit entfernt." : "Favorit gespeichert.",
          ).then((ok) => {
            if (ok && id === item.id) detail.reload();
          })
        }
      >
        {active ? "★" : "☆"}
      </button>
    );
  }
  function options(list: string[]) {
    return list.map((v) => (
      <option key={v} value={v}>
        {de(v)}
      </option>
    ));
  }
  return (
    <div className="fitness">
      <header className="row">
        <h1>{tr("Übungen")}</h1>
        {x || editing ? (
          <button
            className="secondary"
            onClick={() => {
              open("");
              edit(false);
              fail("");
            }}
          >
            ← Zur Liste
          </button>
        ) : (
          <button
            className="action"
            onClick={() => {
              check("");
              edit(true);
            }}
          >
            + Eigene Übung
          </button>
        )}
      </header>
      {error && (
        <>
          <ErrorBanner message={error} />
          <button className="secondary" onClick={reload}>
            Erneut laden
          </button>
        </>
      )}
      <div role="status" className="text-brand-700">
        {pending ? "Katalog wird geladen …" : notice}
      </div>
      {editing ? (
        <form className="panel" onSubmit={save}>
          <label>
            {tr("Name")}
            <input
              name="name"
              required
              maxLength={120}
              defaultValue={x?.name}
              onBlur={(e) => check(e.target.value.trim())}
            />
          </label>
          {matches.error && (
            <p role="alert">Ähnliche Übungen konnten nicht geladen werden.</p>
          )}
          {matches.data?.some((item) => item.id !== id) && (
            <p className="muted">
              Ähnliche Namen im Katalog ·{" "}
              {matches.data
                .filter((item) => item.id !== id)
                .map((item) => de(item.name))
                .join(", ")}
            </p>
          )}
          <div className="fields">
            <label>
              Hauptmuskel
              <select
                name="muscle_group"
                defaultValue={x?.muscle_group ?? "legs"}
              >
                {options(groups)}
              </select>
            </label>
            <label>
              {tr("Ausrüstung")}
              <select
                name="equipment"
                defaultValue={x?.equipment ?? "bodyweight"}
              >
                {options(gears)}
              </select>
            </label>
          </div>
          <label>
            Ausführung
            <textarea
              className="field"
              rows={4}
              required
              name="description"
              defaultValue={x?.description ?? ""}
            />
          </label>
          {x?.guide && (
            <p className="muted">
              Wenn du Name, Ausrüstung oder Hauptmuskel änderst, entfällt die
              Zuordnung zum Standardbild.
            </p>
          )}
          <button disabled={saving} className="action">
            Übung speichern
          </button>
        </form>
      ) : x ? (
        <>
          <article className="panel">
            {detail.pending && (
              <p role="status">Details werden aktualisiert …</p>
            )}
            {detail.error && (
              <p role="alert">
                Aktualisierung fehlgeschlagen. Letzter geladener Stand wird
                angezeigt.
              </p>
            )}
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <div className="h-52 md:h-72">
                  <Image x={x} />
                </div>
                {x.guide?.source && (
                  <p className="mt-2 text-xs text-slate-400">
                    Bild ·{" "}
                    <a
                      className="underline"
                      href={x.guide.source}
                      rel="noreferrer"
                      target="_blank"
                    >
                      {x.guide.author} via wger
                    </a>{" "}
                    ·{" "}
                    <a
                      className="underline"
                      href={x.guide.license}
                      target="_blank"
                      rel="noreferrer"
                    >
                      CC BY-SA 3.0
                    </a>
                  </p>
                )}
              </div>
              <div className="space-y-4">
                <div className="row">
                  <h2>{de(x.name)}</h2>
                  {star(x)}
                </div>
                <p>
                  {muscles.includes(x.muscle_group ?? "") && (
                    <img
                      className="w-full max-h-44 object-contain rounded-xl"
                      src={"/exercises/zone-" + x.muscle_group + ".png"}
                      alt={"Muskelregion · " + de(x.muscle_group)}
                    />
                  )}
                  <span className="muted">Muskelgruppen</span>
                  {de(x.muscle_group)}
                  {x.guide && " · " + x.guide.secondary}
                </p>
                <p>
                  <span className="muted">{tr("Ausrüstung")}</span>
                  {x.name === "Pull-Up" ? "Klimmzugstange" : de(x.equipment)}
                </p>
                <p>
                  <span className="muted">Ausführung</span>
                  {x.description || "Noch keine Anleitung hinterlegt."}
                </p>
                {x.guide?.steps && (
                  <section className="photo-item space-y-3">
                    <strong>Technik · {x.guide.level}</strong>
                    <p className="muted">
                      Orientierung · Prüfung durch Fachpersonal ausstehend
                    </p>
                    {x.guide.steps.map((v, i) => (
                      <p key={i}>
                        <b className="text-brand-500">
                          {["01 Start", "02 Bewegung", "03 Abschluss"][i]}
                        </b>
                        <br />
                        {v}
                      </p>
                    ))}
                    <h3>{x.guide.mistake}?</h3>
                    <p>{x.guide.correction}</p>
                    <small>{x.guide.safety}</small>
                  </section>
                )}
                <Link
                  className="action inline-block"
                  to="/workouts"
                  state={{
                    plan: {
                      name: de(x.name),
                      items: [
                        {
                          exercise_id: x.id,
                          target_sets: 1,
                          target_reps: null,
                          sort_order: 0,
                        },
                      ],
                    },
                  }}
                >
                  Training starten
                </Link>{" "}
                <Link
                  className="secondary"
                  to="/calculators"
                  state={{
                    exercise: {
                      name: x.name,
                      muscle_group: x.muscle_group ?? "",
                    },
                  }}
                >
                  Verbrauch schätzen
                </Link>
              </div>
            </div>
            {x.created_by && (
              <div className="row">
                <button
                  className="secondary"
                  onClick={() => {
                    check("");
                    edit(true);
                  }}
                >
                  Bearbeiten
                </button>
                <button
                  disabled={saving}
                  className="danger"
                  onClick={async () => {
                    if (
                      confirm("Übung entfernen?") &&
                      (await act(
                        () => send("/exercises/" + id, "DELETE"),
                        "Übung entfernt.",
                      ))
                    )
                      open("");
                  }}
                >
                  {tr("Löschen")}
                </button>
              </div>
            )}
          </article>
          <h2>Alternativen für {de(x.muscle_group)}</h2>
          <label>
            {tr("Ausrüstung")}
            <select value={gear} onChange={(e) => choose(e.target.value)}>
              <option value="">{tr("Alle")}</option>
              {options(gears)}
            </select>
          </label>
        </>
      ) : (
        <section className="panel">
          <label>
            {tr("Suche")}
            <input
              type="search"
              placeholder="Name, Muskel oder Gerät"
              value={q}
              onChange={(e) => query(e.target.value)}
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label>
              {tr("Muskelgruppe")}
              <select value={group} onChange={(e) => filter(e.target.value)}>
                <option value="">{tr("Alle")}</option>
                {options(groups)}
              </select>
            </label>
            <label>
              {tr("Ausrüstung")}
              <select value={gear} onChange={(e) => choose(e.target.value)}>
                <option value="">{tr("Alle")}</option>
                {options(gears)}
              </select>
            </label>
          </div>
          <div className="row">
            <button
              className={only ? "action" : "secondary"}
              aria-pressed={only}
              onClick={() => toggle(!only)}
            >
              ★ Favoriten ({data?.count ?? 0})
            </button>
            <button
              disabled={saving || pending}
              className="secondary"
              onClick={() => act(seed, "Standardübungen ergänzt.")}
            >
              Standardübungen ergänzen
            </button>
          </div>
        </section>
      )}
      {!editing && data && (
        <div className="grid gap-3 sm:grid-cols-2">
          {(x ? alternatives(all, x, gear) : shown).map((item) => (
            <article
              key={item.id}
              className="flex items-center rounded-2xl bg-slate-900 border border-slate-800 p-2"
            >
              <button
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
                onClick={() => {
                  open(item.id);
                  window.scrollTo(0, 0);
                }}
              >
                <span className="shrink-0 h-20 w-20">
                  <Image x={item} />
                </span>
                <span className="min-w-0">
                  <strong>{de(item.name)}</strong>
                  <span className="muted">
                    {de(item.muscle_group)} · {de(item.equipment)}
                  </span>
                </span>
              </button>
              {star(item)}
            </article>
          ))}
          {!(x ? alternatives(all, x, gear) : shown).length && (
            <p className="muted">
              {all.length
                ? "Keine Treffer. Ändere die Filter."
                : "Ergänze die Standardübungen oder lege eine eigene Übung an."}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
