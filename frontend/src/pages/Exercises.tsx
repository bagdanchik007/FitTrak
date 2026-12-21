import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import {
  fetchExercises,
  type Exercise,
  de,
  seed,
  alternatives,
} from "../api/exercises";
import { isAuthenticated } from "../lib/auth";
import { ErrorBanner } from "../components/ErrorBanner";

export function Exercises() {
  const [all, set] = useState<Exercise[]>([]);
  const [q, query] = useState("");
  const [group, filter] = useState("");
  const [gear, choose] = useState("");
  const [busy, wait] = useState(true);
  const [error, fail] = useState("");
  async function load(add = false) {
    wait(true);
    fail("");
    try {
      if (add) await seed();
      set(await fetchExercises());
    } catch {
      fail("Übungen konnten nicht geladen werden.");
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    if (isAuthenticated()) load();
  }, []);
  if (!isAuthenticated()) return <Navigate to="/login" />;
  const shown = all.filter(
    (x) =>
      (!group || group === x.muscle_group) &&
      (!gear || gear === x.equipment) &&
      [de(x.name), x.name, de(x.muscle_group), de(x.equipment)]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  return (
    <div className="fitness">
      <h1>Übungssuche</h1>
      <div className="panel">
        <div className="fields">
          <label>
            Suche
            <input
              type="search"
              value={q}
              onChange={(e) => query(e.target.value)}
            />
          </label>
          <label>
            Muskelgruppe
            <select value={group} onChange={(e) => filter(e.target.value)}>
              <option value="">Alle</option>
              {[...new Set(all.map((x) => x.muscle_group))].map(
                (x) =>
                  x && (
                    <option key={x} value={x}>
                      {de(x)}
                    </option>
                  ),
              )}
            </select>
          </label>
          <label>
            Ausrüstung
            <select value={gear} onChange={(e) => choose(e.target.value)}>
              <option value="">Alle</option>
              {[...new Set(all.map((x) => x.equipment))].map(
                (x) =>
                  x && (
                    <option key={x} value={x}>
                      {de(x)}
                    </option>
                  ),
              )}
            </select>
          </label>
        </div>
        <button className="action" disabled={busy} onClick={() => load(true)}>
          Standardübungen ergänzen
        </button>
      </div>
      <ErrorBanner message={error} />
      {busy ? (
        <p>Übungen werden geladen …</p>
      ) : (
        !shown.length &&
        !error && (
          <p>
            {all.length
              ? "Keine Treffer. Ändere die Filter."
              : "Ergänze die Standardübungen für dein Konto."}
          </p>
        )
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        {shown.map((x) => (
          <section className="panel" key={x.id}>
            <h2>{de(x.name)}</h2>
            <p className="muted">
              {de(x.muscle_group)} · {de(x.equipment)}
            </p>
            <details>
              <summary className="cursor-pointer text-emerald-400">
                Alternativen für diese Muskelgruppe
              </summary>
              {alternatives(all, x, gear).map((y) => (
                <p className="mt-2" key={y.id}>
                  {de(y.name)} · {de(y.equipment)}
                </p>
              ))}
              {!alternatives(all, x, gear).length && (
                <p>Keine passende Alternative mit dieser Auswahl.</p>
              )}
            </details>
          </section>
        ))}
      </div>
    </div>
  );
}
