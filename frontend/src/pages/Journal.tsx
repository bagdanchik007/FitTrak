import { useLanguage } from "../components/Language";
import { useState, type FormEvent } from "react";
import { Navigate } from "react-router-dom";
import { isAuthenticated } from "../lib/auth";
import { apiFetch } from "../api/client";
import { useResource, send } from "../hooks/useResource";
import { type JournalEntry } from "../api/journal";
import { Feedback, Pager } from "../components/Feedback";
import { displayDate } from "../lib/dates";
export function Journal() {
  return isAuthenticated() ? <Diary /> : <Navigate to="/login" replace />;
}
function Diary() {
  const { t: tr } = useLanguage();

  const [edit, select] = useState<JournalEntry>();
  const [q, query] = useState("");
  const [page, move] = useState(0);
  const s = useResource(
    () =>
      Promise.all([
        apiFetch<JournalEntry[]>(
          "/journal" +
            (q ? "/search" : "") +
            "?limit=11&skip=" +
            page * 10 +
            "&q=" +
            encodeURIComponent(q),
        ),
        apiFetch<{ count: number }>("/journal/count"),
        apiFetch<{ counts: Record<string, number> }>("/journal/mood-stats"),
        apiFetch<{ positive: number; negative: number; neutral: number }>(
          "/journal/mood-polarity",
        ),
      ]),
    page + ":" + q,
  );
  const entries = s.data?.[0];
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (
      await s.act(
        () =>
          send(
            "/journal" + (edit?.id ? "/" + edit.id : ""),
            edit?.id ? "PATCH" : "POST",
            {
              title: f.get("title"),
              body: f.get("body"),
              mood: f.get("mood") || null,
            },
          ),
        "Eintrag gespeichert.",
      )
    )
      select(undefined);
  }
  return (
    <div className="fitness">
      <div className="row">
        <h1>{tr("Tagebuch")}</h1>
        <button className="action" onClick={() => select({ id: "" })}>
          {tr("+ Neuer Eintrag")}
        </button>
      </div>
      <Feedback state={s} />
      {edit && (
        <form className="panel" key={edit.id} onSubmit={save}>
          <label>
            {tr("Titel")}
            <input
              name="title"
              required
              maxLength={150}
              defaultValue={edit.title}
            />
          </label>
          <label>
            {tr("Wie war dein Training?")}
            <textarea
              className="field"
              name="body"
              required
              rows={4}
              defaultValue={edit.body}
            />
          </label>
          <label>
            {tr("Stimmung")}
            <input name="mood" maxLength={40} defaultValue={edit.mood ?? ""} />
          </label>
          <div className="row">
            <button className="action" disabled={s.saving}>
              {tr("Eintrag speichern")}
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
      {s.data && (
        <details className="panel">
          <summary>
            {tr("Stimmungen ·")} {s.data[1].count} {tr("Einträge")}
          </summary>
          <p>
            {Object.entries(s.data[2].counts)
              .sort((a, b) => b[1] - a[1])
              .map(([a, b]) => a + " (" + b + ")")
              .join(" · ") || tr("Keine Angaben")}
          </p>
          <p className="muted">
            {tr("Nach Stichworten geschätzt ·")} {s.data[3].positive}{" "}
            {tr("positiv ·")} {s.data[3].neutral}{" "}
            {tr("neutral oder unbekannt ·")} {s.data[3].negative}{" "}
            {tr("negativ")}
          </p>
        </details>
      )}
      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          query(String(new FormData(e.currentTarget).get("q")).trim());
          move(0);
        }}
      >
        <label className="flex-1">
          {tr("Titel, Text oder Stimmung")}
          <input type="search" name="q" />
        </label>
        <button className="secondary">{tr("Suchen")}</button>
      </form>
      {entries && !entries.length && <p>{tr("Keine passenden Einträge.")}</p>}
      {entries?.slice(0, 10).map((item) => (
        <article key={item.id} className="panel">
          <span className="muted">
            {item.created_at && displayDate(item.created_at)} ·{" "}
            {item.mood || tr("Ohne Stimmung")}
          </span>
          <h2>{item.title}</h2>
          <p className="whitespace-pre-wrap">{item.body}</p>
          <div className="row">
            <button
              className="secondary"
              onClick={() => {
                select(item);
                window.scrollTo(0, 0);
              }}
            >
              {tr("Bearbeiten")}
            </button>
            <button
              className="danger"
              disabled={s.saving}
              onClick={() => {
                if (confirm(tr("Eintrag entfernen?"))) {
                  select(undefined);
                  s.act(
                    () => send("/journal/" + item.id, "DELETE"),
                    "Eintrag entfernt.",
                  );
                }
              }}
            >
              {tr("Löschen")}
            </button>
          </div>
        </article>
      ))}
      <Pager page={page} move={move} more={(entries?.length ?? 0) > 10} />
    </div>
  );
}
