import { useLanguage } from "../components/Language";
import { apiFetch } from "../api/client";
import { useState, type FormEvent } from "react";
import { Navigate } from "react-router-dom";
import { isAuthenticated } from "../lib/auth";
import { useResource, send } from "../hooks/useResource";
import { fetchGoalsWithProgress, type Goal } from "../api/goals";
import { Feedback } from "../components/Feedback";
import { ProgressBar } from "../components/ProgressBar";
import { displayDate } from "../lib/dates";

export function Goals() {
  return isAuthenticated() ? <Tracker /> : <Navigate to="/login" replace />;
}
function CurrentProgress({ id }: { id: string }) {
  const { t: tr, lang } = useLanguage();

  const s = useResource(() => apiFetch<Goal>("/goals/" + id + "/progress"), id);
  return s.data ? (
    <p className="muted">
      {tr("Gespeicherter Stand ·")}{" "}
      {s.data.is_completed
        ? tr("Erreicht")
        : s.data.percent_complete != null
          ? s.data.percent_complete.toLocaleString(lang) + " %"
          : tr("Ohne Zielwert")}
    </p>
  ) : (
    <Feedback state={s} />
  );
}
function Tracker() {
  const { t: tr, lang } = useLanguage();

  const s = useResource(fetchGoalsWithProgress);
  const [edit, select] = useState<Goal>();
  const [filter, show] = useState("Alle");
  const shown = s.data?.filter(
    (g) => filter === "Alle" || (filter === "Erreicht") === g.is_completed,
  );
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = {
      title: String(f.get("title")).trim(),
      description: f.get("description") || null,
      unit: f.get("unit") || null,
      deadline: f.get("deadline") || null,
      target_value: f.get("target") ? Number(f.get("target")) : null,
      current_value: f.get("current") ? Number(f.get("current")) : null,
    };
    if (
      await s.act(
        () =>
          send(
            "/goals" + (edit?.id ? "/" + edit.id : ""),
            edit?.id ? "PATCH" : "POST",
            body,
          ),
        "Ziel gespeichert.",
      )
    ) {
      select(undefined);
      show("Alle");
    }
  }
  return (
    <div className="fitness">
      <div className="row">
        <h1>{tr("Ziele")}</h1>
        <button className="action" onClick={() => select({ id: "" })}>
          {tr("+ Neues Ziel")}
        </button>
      </div>
      <Feedback state={s} />
      {edit && (
        <form key={edit.id} className="panel" onSubmit={save}>
          {edit.id && <CurrentProgress id={edit.id} />}
          <label>
            {tr("Titel")}
            <input
              name="title"
              defaultValue={edit.title}
              required
              maxLength={150}
            />
          </label>
          <div className="fields">
            <label>
              {tr("Aktueller Wert")}
              <input
                type="number"
                step="any"
                name="current"
                defaultValue={edit.current_value ?? 0}
              />
            </label>
            <label>
              {tr("Zielwert")}
              <input
                name="target"
                type="number"
                step="any"
                defaultValue={edit.target_value ?? ""}
              />
            </label>
            <label>
              {tr("Einheit")}
              <input
                name="unit"
                maxLength={40}
                defaultValue={edit.unit ?? ""}
                placeholder={tr("z. B. kg")}
              />
            </label>
          </div>
          <label>
            {tr("Frist")}
            <input
              type="date"
              name="deadline"
              defaultValue={edit.deadline ?? ""}
            />
          </label>
          <label>
            {tr("Beschreibung")}
            <textarea
              className="field"
              name="description"
              defaultValue={edit.description ?? ""}
            />
          </label>
          <div className="row">
            <button disabled={s.saving} className="action">
              {tr("Ziel speichern")}
            </button>
            <button
              type="button"
              className="secondary"
              onClick={() => select(undefined)}
            >
              {tr("Abbrechen")}
            </button>
          </div>
        </form>
      )}
      <div className="flex flex-wrap gap-2">
        {["Alle", "Offen", "Erreicht"].map((f) => (
          <button
            key={f}
            className={filter === f ? "action" : "secondary"}
            onClick={() => show(f)}
          >
            {f}
          </button>
        ))}
      </div>
      {shown && !shown.length && <p>{tr("Noch keine passenden Ziele.")}</p>}
      {shown?.map((g) => (
        <article key={g.id} className="panel">
          <div className="row">
            <h2>{g.title}</h2>
            <span className={g.is_overdue ? "text-rose-300" : "text-brand-700"}>
              {g.is_completed
                ? tr("Erreicht")
                : g.is_overdue
                  ? tr("Überfällig")
                  : tr("Offen")}{" "}
              {g.deadline && " · " + displayDate(g.deadline)}
            </span>
          </div>
          {g.description && <p>{g.description}</p>}
          {g.target_value != null && (
            <p>
              {(g.current_value ?? 0).toLocaleString(lang)} /{" "}
              {g.target_value.toLocaleString(lang)} {g.unit}{" "}
              {g.percent_complete != null &&
                " · " + g.percent_complete.toLocaleString(lang) + " %"}
            </p>
          )}
          {g.percent_complete != null && (
            <ProgressBar value={g.percent_complete} />
          )}
          <div className="row">
            <button
              className="secondary"
              onClick={() => {
                select(g);
                window.scrollTo(0, 0);
              }}
            >
              {tr("Bearbeiten")}
            </button>
            <button
              disabled={s.saving}
              className="secondary"
              onClick={() =>
                s.act(
                  () =>
                    send(
                      "/goals/" +
                        g.id +
                        (g.is_completed ? "/reopen" : "/complete"),
                      "POST",
                    ),
                  "Zielstatus geändert.",
                )
              }
            >
              {g.is_completed ? tr("Wieder öffnen") : tr("Abschließen")}
            </button>
            <button
              disabled={s.saving}
              className="danger"
              onClick={() => {
                if (confirm(tr("Ziel entfernen?"))) {
                  select(undefined);
                  s.act(
                    () => send("/goals/" + g.id, "DELETE"),
                    "Ziel entfernt.",
                  );
                }
              }}
            >
              {tr("Löschen")}
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
