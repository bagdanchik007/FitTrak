import { useLanguage } from "../components/Language";
import { send } from "../hooks/useResource";
import { FormEvent, useEffect, useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { apiFetch } from "../api/client";
import { fetchExercises, type Exercise, de, equipment } from "../api/exercises";
import { fetchTemplates, type Template } from "../api/templates";
import { isAuthenticated } from "../lib/auth";
import { ErrorBanner } from "../components/ErrorBanner";

export function Templates() {
  const { t: tr } = useLanguage();

  const navigate = useNavigate();
  const [plans, set] = useState<Template[]>([]);
  const [all, catalog] = useState<Exercise[]>([]);
  const [tips, advise] = useState<Record<string, string>>({});
  const [notice, notify] = useState("");
  async function modify(
    id: string,
    method: string,
    suffix: string,
    message: string,
  ) {
    fail("");
    notify("");
    wait(true);
    try {
      await send("/templates/" + id + suffix, method);
      await load();
      notify(message);
    } catch (e) {
      fail(e instanceof Error ? e.message : "Änderung fehlgeschlagen.");
    } finally {
      wait(false);
    }
  }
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
        notify("Plan gespeichert.");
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
      <h1>{tr("Trainingspläne")}</h1>
      <form onSubmit={load} className="panel">
        <div className="fields">
          <label>
            {tr("Ziel")}
            <select name="goal">
              <option value="Muskelaufbau">{tr("Muskelaufbau")}</option>
              <option value="Kraft">{tr("Kraft")}</option>
              <option value="Kraftausdauer">{tr("Kraftausdauer")}</option>
            </select>
          </label>
          <label>
            {tr("Erfahrung")}
            <select name="level">
              <option value="Einstieg">{tr("Einstieg")}</option>
              <option value="Geübt">{tr("Geübt")}</option>
              <option value="Fortgeschritten">{tr("Fortgeschritten")}</option>
            </select>
          </label>
          <label>
            {tr("Tage pro Woche")}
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
          <legend>{tr("Ausrüstung")}</legend>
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
                {tr(label)}
              </label>
            ))}
          </div>
        </fieldset>
        <p className="muted">
          {tr(
            "Das Ziel bestimmt die Wiederholungen, deine Erfahrung die Satzzahl. Ab vier Tagen wechseln die Muskelgruppen. Standardübungen werden ergänzt und jeder Tag als Vorlage gespeichert.",
          )}
        </p>
        <button className="action" disabled={busy}>
          {tr("Wochenplan erstellen und speichern")}
        </button>
      </form>
      <p role="status" className="text-brand-700">
        {tr(notice)}
      </p>
      <ErrorBanner message={tr(error)} />
      {busy ? (
        <p>{tr("Pläne werden geladen …")}</p>
      ) : (
        !plans.length && !error && <p>{tr("Noch keine Pläne gespeichert.")}</p>
      )}
      <section className="panel">
        <h2>{tr("Nächste Steigerung")}</h2>
        {Object.entries(tips).map(([id, t]) => (
          <p key={id}>
            <strong>{tr(name(id))}</strong> · {tr(t)}
          </p>
        ))}
        {!Object.keys(tips).length && (
          <p className="muted">
            {tr("Speichere zuerst ein Training mit Wiederholungen.")}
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
                  {tr(name(x.exercise_id))} · {x.target_sets} ×{" "}
                  {x.target_reps ?? tr("frei")}
                </p>
              ))}
            <div className="row">
              <button
                disabled={busy}
                className="secondary"
                onClick={() => {
                  const n = prompt("Name des Trainingstags", p.name)?.trim();
                  if (n)
                    modify(
                      p.id,
                      "PATCH",
                      "/rename?name=" + encodeURIComponent(n),
                      "Name gespeichert.",
                    );
                }}
              >
                {tr("Umbenennen")}
              </button>
              <button
                disabled={busy}
                className="secondary"
                onClick={() =>
                  modify(p.id, "POST", "/duplicate", "Trainingstag kopiert.")
                }
              >
                {tr("Kopieren")}
              </button>
              <button
                disabled={busy}
                className="secondary"
                onClick={async () => {
                  wait(true);
                  fail("");
                  try {
                    const plan = await apiFetch<Template>("/templates/" + p.id);
                    navigate("/workouts", { state: { plan } });
                  } catch {
                    fail(
                      "Plan nicht mehr verfügbar. Bitte lade die Seite neu.",
                    );
                  } finally {
                    wait(false);
                  }
                }}
              >
                {tr("Training starten")}
              </button>
              <button
                disabled={busy}
                className="text-rose-300"
                onClick={() => {
                  if (confirm(tr("Vorlage entfernen?")))
                    modify(p.id, "DELETE", "", "Vorlage entfernt.");
                }}
              >
                {tr("Entfernen")}
              </button>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
