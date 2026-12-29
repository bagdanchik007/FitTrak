import { useLanguage } from "../components/Language";
import { MealLibrary } from "../components/MealLibrary";
import { MealPhoto } from "../components/MealPhoto";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Category, FoodSearch } from "../components/FoodSearch";
import { FormEvent, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { apiFetch } from "../api/client";
import { ErrorBanner } from "../components/ErrorBanner";
import { isAuthenticated } from "../lib/auth";
import { toInputDate } from "../lib/dates";

const labels = {
  kcal: "Kalorien (kcal)",
  protein: "Eiweiß (g)",
  carbs: "Kohlenhydrate (g)",
  fat: "Fett (g)",
};
type Nutrients = Record<keyof typeof labels, number>;
export type Report = {
  profile:
    | (Partial<Nutrients> & {
        steps: number;
        weight: number;
        height: number;
        age: number;
        sex: string;
        activity: string;
      })
    | null;
  estimate: number | null;
  distance: number | null;
  log: {
    steps: number;
    stride_cm: number;
    source: string;
    synced_at: string | null;
    distance_m: number | null;
  } | null;
  totals: Nutrients;
  remaining: number | null;
  meals: (Nutrients & {
    id: string;
    name: string;
    food_id: string | null;
    quantity: number | null;
    quantity_unit: string | null;
    meal_type: string | null;
  })[];
};
const keys = Object.keys(labels) as (keyof Nutrients)[];
const num = (n: number) => n.toLocaleString("de-DE");
function Meter({
  label,
  value,
  goal,
}: {
  label: string;
  value: number;
  goal?: number | null;
}) {
  return (
    <div>
      <span className="muted">{label}</span>
      <strong className="text-xl">{num(value)}</strong>
      {goal ? (
        <>
          {" "}
          / {num(goal)}{" "}
          <span className="text-brand-700">
            {" "}
            · {Math.round((value / goal) * 100)} %
          </span>
          <progress
            aria-label={label}
            value={Math.min(value, goal)}
            max={goal}
          />
        </>
      ) : null}
    </div>
  );
}
export function Daily({ steps = false }) {
  const { t: tr } = useLanguage();

  const [day, setDay] = useState(toInputDate());
  function shift(n: number) {
    const d = new Date(day + "T12:00");
    d.setDate(d.getDate() + n);
    setDay(toInputDate(d));
  }
  if (!isAuthenticated()) return <Navigate to="/login" replace />;
  return (
    <div className="fitness">
      <div className="flex flex-wrap justify-between gap-3">
        <h1>{steps ? tr("Schritte & Distanz") : tr("Ernährung")}</h1>
        <div className="flex items-center gap-1">
          <button
            className="secondary"
            aria-label="Vorheriger Tag"
            onClick={() => shift(-1)}
          >
            <ChevronLeft size={16} />
          </button>
          <input
            aria-label="Tag"
            type="date"
            value={day}
            onChange={(e) => e.target.value && setDay(e.target.value)}
          />
          <button
            className="secondary"
            aria-label="Nächster Tag"
            onClick={() => shift(1)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
      <Entries key={day + steps} day={day} steps={steps} />
    </div>
  );
}
function Entries({ day, steps }: { day: string; steps: boolean }) {
  const { t: tr } = useLanguage();

  const url = "/daily/" + day;
  const [data, set] = useState<Report>();
  const [error, fail] = useState("");
  const [busy, wait] = useState(false);
  const [notice, say] = useState("");
  useEffect(() => {
    apiFetch<Report>(url)
      .then(set)
      .catch(() => fail("Tagesdaten konnten nicht geladen werden."));
  }, [url]);
  async function save(path: string, e?: FormEvent<HTMLFormElement>) {
    e?.preventDefault();
    const form = e?.currentTarget;
    const body: Record<string, string | number | null> = {};
    if (form)
      new FormData(form).forEach(
        (value, k) =>
          (body[k] =
            k === "meal_type"
              ? String(value) || null
              : ["name", "sex", "activity"].includes(k)
                ? String(value)
                : value === ""
                  ? null
                  : Number(value)),
      );
    wait(true);
    fail("");
    say("");
    try {
      set(
        await apiFetch<Report>(url + "/" + path, {
          method: !form ? "DELETE" : path === "meals" ? "POST" : "PUT",
          body: form ? JSON.stringify(body) : undefined,
        }),
      );
      if (path === "meals") form?.reset();
      say(form ? "Gespeichert." : "Mahlzeit entfernt.");
    } catch {
      fail("Speichern fehlgeschlagen. Prüfe Eingaben und Verbindung.");
    } finally {
      wait(false);
    }
  }
  if (!data)
    return error ? (
      <ErrorBanner message={error} />
    ) : (
      <p role="status">Tagesdaten werden geladen …</p>
    );
  const { profile: p, estimate, log, meals, totals, distance } = data;
  function macros(goals = false) {
    return keys.map((k) => (
      <label key={k}>
        {labels[k]}
        {goals && k === "kcal" ? " · optional" : ""}
        <input
          type="number"
          name={k}
          required={!goals || k !== "kcal"}
          min={goals ? 1 : 0}
          max={k === "kcal" ? 20000 : k === "carbs" ? 2000 : 1000}
          step={goals || k === "kcal" ? 1 : 0.01}
          defaultValue={goals ? (p?.[k] ?? "") : ""}
        />
      </label>
    ));
  }
  return (
    <>
      <ErrorBanner message={error} />
      <p className="empty:hidden text-brand-700" role="status">
        {busy ? "Wird gespeichert …" : notice}
      </p>
      {steps ? (
        <section className="panel">
          {log ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <Meter
                label={
                  "Schritte · " +
                  ({
                    manual: "manuell",
                    health_connect: "Health Connect",
                    healthkit: "Apple Health",
                    pedometer: "Schrittzähler",
                  }[log.source] ?? log.source)
                }
                value={log.steps}
                goal={p?.steps}
              />
              <div>
                <span className="muted">
                  {log.distance_m == null
                    ? "Geschätzte Strecke"
                    : "Übernommene Strecke"}
                </span>
                {log.synced_at && (
                  <p>
                    Synchronisiert am{" "}
                    {new Date(log.synced_at).toLocaleString("de-DE")}
                  </p>
                )}
                <strong className="text-xl">{num(distance!)} km</strong>
              </div>
            </div>
          ) : (
            <p>Noch keine Schritte eingetragen.</p>
          )}
          <form className="space-y-4" onSubmit={(e) => save("steps", e)}>
            <div className="fields">
              <label>
                Schritte am Tag
                <input
                  required
                  type="number"
                  name="steps"
                  min="0"
                  max="200000"
                  defaultValue={log?.steps}
                />
              </label>
              <label>
                Schrittlänge (cm)
                <input
                  required
                  type="number"
                  name="stride_cm"
                  step="0.1"
                  min="10"
                  max="200"
                  defaultValue={log?.stride_cm ?? 75}
                />
              </label>
            </div>
            <p className="muted">
              Manuelle Eingabe ersetzt die Tagessumme. 75 cm sind ein Startwert.
              Strecke = Schritte × Schrittlänge.
            </p>
            <button disabled={busy} className="action">
              Schritte speichern
            </button>
          </form>
        </section>
      ) : (
        <>
          <section className="panel">
            <div className="nutrients grid gap-5 sm:grid-cols-2">
              {keys.map((k) => (
                <Meter
                  key={k}
                  label={labels[k]}
                  value={totals[k]}
                  goal={p?.[k] ?? (k === "kcal" ? estimate : null)}
                />
              ))}
            </div>
            <p className="muted">
              {data.remaining != null &&
                (data.remaining < 0
                  ? num(-data.remaining) + " kcal über dem Ziel · "
                  : num(data.remaining) + " kcal übrig · ")}
              {p?.kcal
                ? "Kalorienziel selbst gewählt"
                : p
                  ? "Kalorienziel geschätzt"
                  : "Tagesziele unten einrichten"}
            </p>
          </section>
          <MealLibrary meals={meals} day={day} saved={set} />
          <MealPhoto url={url} saved={set} />
          <FoodSearch
            url={url}
            busy={busy}
            wait={wait}
            saved={(r) => {
              set(r);
              say("");
              fail("");
            }}
          />
          <form className="panel" onSubmit={(e) => save("meals", e)}>
            <h2>Mahlzeit manuell eintragen</h2>
            <Category optional />
            <label>
              Bezeichnung
              <input
                name="name"
                required
                maxLength={120}
                pattern=".*\S.*"
                placeholder="z. B. Haferflocken mit Obst"
              />
            </label>
            <div className="fields">{macros()}</div>
            <button className="action" disabled={busy}>
              Mahlzeit speichern
            </button>
          </form>
          <section className="panel">
            <h2>Ernährungstagebuch</h2>
            {!meals.length && (
              <p className="muted">
                Für diesen Tag gibt es noch keine Mahlzeiten.
              </p>
            )}
            {meals.map((m) => (
              <div
                key={m.id}
                className="border-t border-slate-800 pt-3 break-words"
              >
                <button
                  className="float-right text-rose-300"
                  disabled={busy}
                  onClick={() => {
                    if (confirm("Mahlzeit entfernen?")) save("meals/" + m.id);
                  }}
                >
                  Entfernen
                </button>
                <strong>
                  {m.name} · {num(m.kcal)} kcal
                </strong>
                <p className="muted">
                  {m.meal_type && m.meal_type + " · "}
                  {m.food_id && m.quantity
                    ? num(m.quantity) +
                      " " +
                      m.quantity_unit +
                      " · Open Food Facts"
                    : "Manuell"}
                </p>
                <p className="muted">
                  {num(m.protein)} g Eiweiß · {num(m.carbs)} g Kohlenhydrate ·{" "}
                  {num(m.fat)} g Fett
                </p>
              </div>
            ))}
          </section>
        </>
      )}
      <details className="panel" open={!p}>
        <summary className="cursor-pointer font-semibold">
          Profil & Tagesziele für alle Tage
        </summary>
        <p className="muted">
          Geschätzter Erhaltungsbedarf für Erwachsene nach Mifflin-St Jeor. Die
          Aktivität umfasst auch Training und Schritte. Lass das Kalorienziel
          leer, um die Schätzung zu verwenden.
        </p>
        <form className="space-y-4" onSubmit={(e) => save("profile", e)}>
          <div className="fields">
            <label>
              Gewicht (kg)
              <input
                required
                type="number"
                step="0.1"
                min="30"
                max="400"
                name="weight"
                defaultValue={p?.weight}
              />
            </label>
            <label>
              Größe (cm)
              <input
                required
                type="number"
                min="100"
                max="250"
                name="height"
                defaultValue={p?.height}
              />
            </label>
            <label>
              Alter (Jahre)
              <input
                required
                type="number"
                min="18"
                max="110"
                name="age"
                defaultValue={p?.age}
              />
            </label>
            <label>
              Formelvariante
              <select required name="sex" defaultValue={p?.sex ?? ""}>
                <option value="">Bitte wählen</option>
                <option value="w">Weiblich</option>
                <option value="m">Männlich</option>
              </select>
            </label>
            <label>
              {tr("Aktivität")}
              <select name="activity" defaultValue={p?.activity}>
                <option value="low">Gering</option>
                <option value="medium">Mittel</option>
                <option value="high">Hoch</option>
              </select>
            </label>
            <label>
              Schrittziel
              <input
                required
                type="number"
                min="1"
                max="200000"
                name="steps"
                defaultValue={p?.steps}
              />
            </label>
            {macros(true)}
          </div>
          <button className="action" disabled={busy}>
            Ziele speichern
          </button>
        </form>
      </details>
      {estimate != null && (
        <p>Geschätzter Tagesbedarf · {num(estimate)} kcal</p>
      )}
    </>
  );
}
