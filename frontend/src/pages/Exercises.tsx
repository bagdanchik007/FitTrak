import { names as targets } from "../api/load";
import { Academy, Attach } from "../components/Academy";
import { useSearchParams } from "react-router-dom";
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
  const { t: tr } = useLanguage();

  return (
    <img
      className="exercise-image rounded-xl bg-white object-contain w-full h-full"
      loading="lazy"
      src={x.guide?.image || fallback}
      alt={x.guide?.image ? tr(de(x.name)) : tr("Übung ohne Abbildung")}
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
  const { t: tr, lang } = useLanguage();

  const { data, act, pending, saving, notice, error, fail, reload } =
    useResource(load);
  const all = data?.all ?? [];
  const [q, query] = useState("");
  const [group, filter] = useState("");
  const [gear, choose] = useState("");
  const [only, toggle] = useState(false);
  const [params] = useSearchParams();
  const [id, open] = useState(
    params.get("exercise")?.match(/^[0-9a-f-]{36}$/i)?.[0] ?? "",
  );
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
          tr(de(x.name)),
          tr(de(x.muscle_group)),
          tr(de(x.equipment)),
          tr(x.guide?.secondary),
          ...[
            ...(x.muscles?.primary ?? []),
            ...(x.muscles?.secondary ?? []),
          ].map((k) => tr(targets[k])),
        ]
          .join(" ")
          .toLowerCase()
          .includes(q.trim().toLowerCase()),
    )
    .sort((a, b) => tr(de(a.name)).localeCompare(tr(de(b.name)), lang));
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const primary = f.getAll("primary"),
      secondary = f.getAll("secondary");
    if (
      primary.length > 3 ||
      secondary.length > 6 ||
      (!primary.length && secondary.length) ||
      primary.some((v) => secondary.includes(v))
    ) {
      fail("Muskelzuordnung prüfen");
      return;
    }
    const body = {
      target_map: primary.length ? { primary, secondary } : null,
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
        aria-label={tr(de(item.name)) + (" " + tr("als Favorit") + "")}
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
        {tr(de(v))}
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
            {tr("← Zur Liste")}
          </button>
        ) : (
          <button
            className="action"
            onClick={() => {
              check("");
              edit(true);
            }}
          >
            {tr("+ Eigene Übung")}
          </button>
        )}
      </header>
      {error && (
        <>
          <ErrorBanner message={tr(error)} />
          <button className="secondary" onClick={reload}>
            {tr("Erneut laden")}
          </button>
        </>
      )}
      <div role="status" className="text-brand-700">
        {pending ? tr("Katalog wird geladen …") : tr(notice)}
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
            <p role="alert">
              {tr("Ähnliche Übungen konnten nicht geladen werden.")}
            </p>
          )}
          {matches.data?.some((item) => item.id !== id) && (
            <p className="muted">
              {tr("Ähnliche Namen im Katalog ·")}{" "}
              {matches.data
                .filter((item) => item.id !== id)
                .map((item) => de(item.name))
                .join(", ")}
            </p>
          )}
          <div className="fields">
            <label>
              {tr("Hauptmuskel")}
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
          <details>
            <summary>{tr("Muskelzuordnung")}</summary>
            {x?.guide && (
              <p>{tr("Eigene Zuordnung ersetzt die Standardanleitung.")}</p>
            )}
            {(["primary", "secondary"] as const).map((role) => (
              <fieldset key={role}>
                <legend>
                  {tr(role === "primary" ? "Hauptmuskel" : "Nebenmuskel")} · 0–
                  {role === "primary" ? 3 : 6}
                </legend>
                <div className="fields">
                  {Object.entries(targets).map(([k, label]) => (
                    <label key={k}>
                      <input
                        name={role}
                        type="checkbox"
                        value={k}
                        defaultChecked={x?.target_map?.[role].includes(k)}
                      />{" "}
                      {tr(label)}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
          </details>
          <label>
            {tr("Ausführung")}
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
              {tr(
                "Wenn du Name, Ausrüstung oder Hauptmuskel änderst, entfällt die Zuordnung zum Standardbild.",
              )}
            </p>
          )}
          <button disabled={saving} className="action">
            {tr("Übung speichern")}
          </button>
        </form>
      ) : x ? (
        <>
          <article className="panel">
            {detail.pending && (
              <p role="status">{tr("Details werden aktualisiert …")}</p>
            )}
            {detail.error && (
              <p role="alert">
                {tr(
                  "Aktualisierung fehlgeschlagen. Letzter geladener Stand wird angezeigt.",
                )}
              </p>
            )}
            <div>
              <div className="space-y-4">
                {" "}
                <div className="row">
                  <h2>{tr(de(x.name))}</h2>
                  {star(x)}
                </div>
                <p>
                  <span className="muted">{tr("Ausrüstung")}</span>
                  {x.name === "Pull-Up"
                    ? tr("Klimmzugstange")
                    : tr(de(x.equipment))}
                </p>
                <Academy key={x.id} x={x}>
                  {" "}
                  <div className="h-52 md:h-72">
                    <Image x={x} />
                  </div>
                  {x.guide?.source && (
                    <p className="mt-2 text-xs text-slate-400">
                      {tr("Bild ·")}{" "}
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
                </Academy>{" "}
                <p>
                  <span className="muted">{tr("Ausführung")}</span>
                  {(x.guide ? tr(x.description) : x.description) ||
                    tr("Noch keine Anleitung hinterlegt.")}
                </p>
                {x.guide?.steps && (
                  <section className="photo-item space-y-3">
                    <strong>
                      {tr("Technik ·")} {tr(x.guide.level)}
                    </strong>
                    <p className="muted">
                      {tr(
                        "Orientierung · Prüfung durch Fachpersonal ausstehend",
                      )}
                    </p>
                    {x.guide.steps.map((v, i) => (
                      <p key={i}>
                        <b className="text-brand-500">
                          {
                            [
                              tr("01 Start"),
                              tr("02 Bewegung"),
                              tr("03 Abschluss"),
                            ][i]
                          }
                        </b>
                        <br />
                        {tr(v)}
                      </p>
                    ))}
                    <h3>{tr("Atmung")}</h3>
                    <p>
                      {tr(
                        "Bei leichter Last ruhig weiteratmen und bei Anstrengung ausatmen.",
                      )}
                    </p>
                    <h3>{tr("Bewegungsumfang")}</h3>
                    <p>
                      {tr(
                        "Nur so weit bewegen, wie die Position stabil und schmerzfrei bleibt.",
                      )}
                    </p>
                    <h3>
                      {tr("Häufiger Fehler")} · {tr(x.guide.mistake)}
                    </h3>
                    <p>
                      <strong>{tr("Korrektur")} · </strong>
                      {tr(x.guide.correction)}
                    </p>
                    {x.guide.checks?.map((c) => (
                      <details
                        key={c.issue}
                        className="rounded-xl border border-zinc-500/40 p-3"
                      >
                        <summary className="cursor-pointer font-semibold">
                          {tr(c.issue)}
                        </summary>
                        <p className="mt-2">{tr(c.correction)}</p>
                      </details>
                    ))}
                    <small>{tr(x.guide.safety)}</small>
                    {x.guide.reference && (
                      <p>
                        <a
                          className="underline"
                          target="_blank"
                          rel="noreferrer"
                          href={x.guide.reference}
                        >
                          StrengthLog · {tr(de(x.name))}
                        </a>
                      </p>
                    )}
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
                  {tr("Training starten")}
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
                  {tr("Verbrauch schätzen")}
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
                  {tr("Bearbeiten")}
                </button>
                <button
                  disabled={saving}
                  className="danger"
                  onClick={async () => {
                    if (
                      confirm(tr("Übung entfernen?")) &&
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
          <h2>
            {tr("Alternativen für")} {tr(de(x.muscle_group))}
          </h2>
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
              placeholder={tr("Name, Muskel oder Gerät")}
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
              {tr("★ Favoriten (")}
              {data?.count ?? 0})
            </button>
            <button
              disabled={saving || pending}
              className="secondary"
              onClick={() => act(seed, "Standardübungen ergänzt.")}
            >
              {tr("Standardübungen ergänzen")}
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
                  <strong>{tr(de(item.name))}</strong>
                  <span className="muted">
                    {tr(de(item.muscle_group))} · {tr(de(item.equipment))}
                  </span>
                </span>
              </button>
              {star(item)}
            </article>
          ))}
          {!(x ? alternatives(all, x, gear) : shown).length && (
            <p className="muted">
              {all.length
                ? tr("Keine Treffer. Ändere die Filter.")
                : tr(
                    "Ergänze die Standardübungen oder lege eine eigene Übung an.",
                  )}
            </p>
          )}
        </div>
      )}
      {x && !editing && <Attach id={x.id} key={x.id} />}
    </div>
  );
}
