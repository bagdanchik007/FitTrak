import { useLanguage } from "./Language";
import { useState } from "react";
import {
  root,
  portion,
  summary,
  search,
  toggle,
  applyLabel,
  type Entry,
  type Template,
} from "../api/mealTemplates";
import { apiFetch } from "../api/client";
import { useResource, send } from "../hooks/useResource";
import type { Report } from "../pages/Daily";
import { Feedback } from "./Feedback";
type Props = { day: string; meals: Entry[]; saved: (d: Report) => void };
export function MealLibrary(props: Props) {
  const { t: tr } = useLanguage();

  const [open, show] = useState(false);
  return (
    <section className="panel">
      <button
        className="secondary"
        aria-expanded={open}
        onClick={() => show(!open)}
      >
        {tr("Vorlagen & Favoriten")} {open ? "−" : "+"}
      </button>
      {open && <Library {...props} />}
    </section>
  );
}
function Library({ day, meals, saved }: Props) {
  const { t: tr } = useLanguage();

  const s = useResource(() => apiFetch<Template[]>(root));
  const act = s.act,
    request = send,
    busy = s.saving;
  const apply = (path: string) =>
    act(
      async () => saved(await send<Report>(path, "POST")),
      "Im Tagebuch eingetragen.",
    );
  const [name, setName] = useState(""),
    [q, setQ] = useState(""),
    [ids, select] = useState<string[]>([]);
  const meal_ids = ids.filter((id) => meals.some((m) => m.id === id));
  const invalid =
    busy || !meal_ids.length || meal_ids.length > 30 || !name.trim();
  async function create() {
    if (
      await act(
        () => request(root, "POST", { day, meal_ids, name }),
        "Vorlage gespeichert.",
      )
    ) {
      select([]);
      setName("");
      setQ("");
    }
  }
  const rows = search(s.data ?? [], q);
  return (
    <>
      <Feedback state={s} />
      <div className="space-y-3 mt-3 break-words">
        {meals.length > 0 ? (
          <details>
            <summary className="cursor-pointer py-3">
              {tr("Aus Tagesprotokoll erstellen")}
            </summary>
            <p>{tr("Wähle bis zu 30 Einträge.")}</p>
            {meals.map((m) => (
              <button
                key={m.id}
                aria-pressed={ids.includes(m.id)}
                className={ids.includes(m.id) ? "action" : "secondary"}
                onClick={() => select(toggle(ids, m.id))}
              >
                {ids.includes(m.id) ? "✓ " : "+ "}
                {portion(m, tr)}
              </button>
            ))}
            <label>
              {tr("Vorlagenname")}
              <input
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <button className="action" disabled={invalid} onClick={create}>
              {tr("Vorlage speichern")}
            </button>
          </details>
        ) : (
          <p>{tr("Erfasse eine Mahlzeit, um sie als Vorlage zu speichern.")}</p>
        )}
        {!!s.data?.length && (
          <input
            aria-label={tr("Vorlagen suchen")}
            placeholder={tr("Name oder Zutat")}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        )}
        {s.data && !rows.length && (
          <p>{q ? tr("Keine Treffer.") : tr("Noch keine Vorlagen.")}</p>
        )}
        {rows.map((m) => {
          const path = root + "/" + m.id;
          return (
            <article
              key={m.id}
              className="space-y-2 border-t border-[#292929] pt-3"
            >
              <strong>
                {m.favorite ? "★ " : ""}
                {m.name}
              </strong>
              <p>{summary(m, tr)}</p>
              {m.items.map((item, i) => (
                <p key={i} className="text-sm">
                  {portion(item, tr)}
                </p>
              ))}
              <div className="flex flex-wrap gap-2">
                <button
                  className="action"
                  disabled={busy}
                  onClick={() => apply(path + "/apply/" + day)}
                >
                  {tr(applyLabel(day))}
                </button>
                <button
                  className="secondary"
                  disabled={busy}
                  onClick={() =>
                    act(
                      () => request(path, "PATCH", { favorite: !m.favorite }),
                      "Favoriten aktualisiert.",
                    )
                  }
                >
                  {m.favorite ? tr("Favorit entfernen") : tr("Als Favorit")}
                </button>
                <button
                  className="secondary"
                  disabled={busy}
                  onClick={() => {
                    if (
                      confirm(
                        "Nur die Vorlage löschen? Tagebucheinträge bleiben erhalten.",
                      )
                    )
                      void act(
                        () => request(path, "DELETE"),
                        "Vorlage gelöscht.",
                      );
                  }}
                >
                  {tr("Vorlage löschen")}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
