import { FormEvent, useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { apiFetch } from "../api/client";
import { fetchExercises, type Exercise, de, equipment } from "../api/exercises";
import { fetchTemplates, type Template } from "../api/templates";
import { isAuthenticated } from "../lib/auth";
import { ErrorBanner } from "../components/ErrorBanner";

export function Templates() {
  const [plans, set] = useState<Template[]>([]);
  const [all, catalog] = useState<Exercise[]>([]);
  const [tips, advise] = useState<Record<string, string>>({});
  const [busy, wait] = useState(true);
  const [error, fail] = useState("");
  async function load(e?: FormEvent<HTMLFormElement>) {
    e?.preventDefault();
    wait(true);
    fail("");
    try {
      if (e) {
        const form = new FormData(e.currentTarget);
        const gear = form.getAll("equipment");
        if (!gear.length) {
          fail("Wähle mindestens eine Ausrüstung.");
          return;
        }
        await apiFetch("/templates/generate", {
          method: "POST",
          body: JSON.stringify({
            goal: form.get("goal"),
            level: form.get("level"),
            days: Number(form.get("days")),
            equipment: gear,
          }),
        });
      }
      set(await fetchTemplates());
      catalog(await fetchExercises());
      advise(await apiFetch<Record<string, string>>("/templates/progression"));
    } catch {
      fail(
        "Pläne konnten nicht verarbeitet werden. Bitte lade die Seite erneut.",
      );
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    if (isAuthenticated()) load();
  }, []);
  if (!isAuthenticated()) return <Navigate to="/login" />;
  const name = (id: string) => de(all.find((x) => x.id === id)?.name);
  return (
    <div className="fitness">
      <h1>Trainingspläne</h1>
      <form onSubmit={load} className="panel">
        <div className="fields">
          <label>
            Ziel
            <select name="goal">
              <option>Muskelaufbau</option>
              <option>Kraft</option>
              <option>Kraftausdauer</option>
            </select>
          </label>
          <label>
            Erfahrung
            <select name="level">
              <option>Einstieg</option>
              <option>Geübt</option>
              <option>Fortgeschritten</option>
            </select>
          </label>
          <label>
            Tage pro Woche
            <input
              type="number"
              name="days"
              required
              min={1}
              max={7}
              defaultValue={3}
            />
          </label>
        </div>
        <fieldset>
          <legend>Ausrüstung</legend>
          <div className="flex flex-wrap gap-4">
            {Object.entries(equipment).map(([v, label]) => (
              <label key={v}>
                <input
                  style={{ display: "inline", width: "auto" }}
                  type="checkbox"
                  name="equipment"
                  defaultChecked={v === "bodyweight"}
                  value={v}
                />{" "}
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        <p className="muted">
          Das Ziel bestimmt die Wiederholungen, deine Erfahrung die Satzzahl. Ab
          vier Tagen wechseln die Muskelgruppen. Standardübungen werden ergänzt
          und jeder Tag als Vorlage gespeichert.
        </p>
        <button className="action" disabled={busy}>
          Wochenplan erstellen und speichern
        </button>
      </form>
      <ErrorBanner message={error} />
      {busy ? (
        <p>Pläne werden geladen …</p>
      ) : (
        !plans.length && !error && <p>Noch keine Pläne gespeichert.</p>
      )}
      <section className="panel">
        <h2>Nächste Steigerung</h2>
        {Object.entries(tips).map(([id, t]) => (
          <p key={id}>
            <strong>{name(id)}</strong> · {t}
          </p>
        ))}
        {!Object.keys(tips).length && (
          <p className="muted">
            Speichere zuerst ein Training mit Wiederholungen.
          </p>
        )}
      </section>
      <div className="grid gap-4 md:grid-cols-2">
        {plans.map((p) => (
          <section className="panel" key={p.id}>
            <h2>{p.name}</h2>
            <p className="muted">{p.description}</p>
            {[...p.items]
              .sort((a, b) => a.sort_order - b.sort_order)
              .map((x, i) => (
                <p key={i}>
                  {name(x.exercise_id)} · {x.target_sets} ×{" "}
                  {x.target_reps ?? "frei"}
                </p>
              ))}
            <div className="flex justify-between">
              <Link
                to="/workouts"
                state={{ plan: p }}
                className="text-emerald-400"
              >
                Training starten
              </Link>
              <button
                disabled={busy}
                className="text-rose-300"
                onClick={async () => {
                  if (confirm("Vorlage entfernen?"))
                    try {
                      await apiFetch("/templates/" + p.id, {
                        method: "DELETE",
                      });
                      set(plans.filter((x) => x.id !== p.id));
                    } catch {
                      fail("Entfernen fehlgeschlagen.");
                    }
                }}
              >
                Entfernen
              </button>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
