import { useLanguage } from "../components/Language";
import { useEffect, useState, useRef } from "react";
import { Link, Navigate } from "react-router-dom";
import { isAuthenticated } from "../lib/auth";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { fetchExercises, de } from "../api/exercises";
import { fetchLiveStatus, openLiveSessionSocket } from "../api/live";
import { formatMmss } from "../lib/formatMmss";
import { useResource } from "../hooks/useResource";
import { Feedback } from "../components/Feedback";

export function LiveSession() {
  const { t: tr } = useLanguage();

  useDocumentTitle(tr("Live-Training"));
  return isAuthenticated() ? <Session /> : <Navigate to="/login" replace />;
}
type Snapshot = {
  started_at: string;
  last_event: string;
  set_count: number;
  exercise_name?: string;
};
function Session() {
  const { t: tr } = useLanguage();

  const state = useResource(() =>
    Promise.all([fetchExercises(), fetchLiveStatus()]),
  );
  const [status, change] = useState("Verbindung wird aufgebaut …");
  const [session, set] = useState<Snapshot>();
  const [seconds, tick] = useState(0);
  const [exercise, choose] = useState("");
  const [logged, log] = useState<string[]>([]);
  const [error, fail] = useState("");
  const socket = useRef<WebSocket | null>(null);
  const ended = session?.last_event === "ended";
  const catalog = state.data?.[0] ?? [];
  useEffect(() => {
    if (!state.data) return;
    let active = true;
    const ws = openLiveSessionSocket();
    if (!ws) return;
    socket.current = ws;
    ws.onclose = () => {
      if (active) change("Verbindung getrennt");
    };
    ws.onmessage = (e) => {
      if (!active) return;
      try {
        const { type, session: s } = JSON.parse(e.data);
        if (!s) throw Error();
        change("Verbunden");
        set(s);
        if (type === "ack" && s.last_event === "set_logged")
          log((prev) => [...prev, s.exercise_name]);
        if (s.last_event === "ended") ws.close();
      } catch {
        fail(
          "Antwort konnte nicht gelesen werden. Bitte prüfe die Satzanzahl.",
        );
      }
    };
    return () => {
      active = false;
      ws.close();
    };
  }, [state.data]);
  useEffect(() => {
    if (!session?.started_at || ended || status !== "Verbunden") return;
    const start = Date.parse(session.started_at);
    const update = () =>
      tick(Math.max(0, Math.floor((Date.now() - start) / 1000)));
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [session?.started_at, ended, status]);
  function send(event: string) {
    if (socket.current?.readyState !== WebSocket.OPEN) {
      fail("Keine Verbindung.");
      return;
    }
    socket.current.send(
      JSON.stringify({ event, exercise_name: exercise.trim() }),
    );
  }
  const items = logged.map((title, i) => ({
    exercise_id: catalog.find((x) => de(x.name) === title)?.id ?? "",
    target_sets: 1,
    target_reps: null,
    sort_order: i,
  }));
  return (
    <div className="fitness">
      <h1>{tr("Live-Training")}</h1>
      <Feedback state={state} />
      {state.data && (
        <section className="panel">
          <div className="row">
            <strong className="text-3xl">{formatMmss(seconds)}</strong>
            <span role="status" className="text-brand-500">
              {ended ? tr("Training beendet") : tr(status)}
            </span>
          </div>
          {state.data[1].active && (
            <p className="muted">
              {tr("Du bist einer laufenden Sitzung beigetreten.")}
            </p>
          )}
          {error && <p role="alert">{tr(error)}</p>}
          <p aria-live="polite">
            {tr("Sätze in der Sitzung ·")} {session?.set_count ?? 0}{" "}
            {session?.exercise_name && " · " + session.exercise_name}
          </p>
          {!ended && (
            <fieldset className="space-y-4" disabled={status !== "Verbunden"}>
              <label>
                {tr("Übung")}
                <input
                  list="exercises"
                  maxLength={120}
                  value={exercise}
                  onChange={(e) => choose(e.target.value)}
                  placeholder={tr("Übung suchen oder eingeben")}
                />
              </label>
              <datalist id="exercises">
                {catalog.map((x) => (
                  <option key={x.id} value={de(x.name)} />
                ))}
              </datalist>
              <div className="flex flex-wrap gap-2">
                <button
                  className="action"
                  disabled={!exercise.trim()}
                  onClick={() => send("set_logged")}
                >
                  {tr("Satz zählen")}
                </button>
                <button
                  className="secondary"
                  disabled={!exercise.trim()}
                  onClick={() => send("exercise_changed")}
                >
                  {tr("Übung wechseln")}
                </button>
                <button className="secondary" onClick={() => send("ended")}>
                  {tr("Training beenden")}
                </button>
              </div>
            </fieldset>
          )}
          <h2>{tr("Auf diesem Gerät bestätigt")}</h2>
          <p className="muted">
            {tr(
              "Nur die hier gezählten Sätze werden ins Formular übernommen. Ergänze dort Wiederholungen, Gewicht und gegebenenfalls die Übung. Erst beim Speichern entsteht ein Training. Beim Verlassen geht der Entwurf verloren.",
            )}
          </p>
          {logged.length ? (
            <>
              <ol className="list-decimal pl-6">
                {logged.map((x, i) => (
                  <li key={i}>{x}</li>
                ))}
              </ol>
              <Link
                className="action"
                to="/workouts"
                state={{
                  minutes: Math.max(1, Math.round(seconds / 60)),
                  plan: { name: "Live-Training", items },
                }}
              >
                {tr("Sätze ins Protokoll übernehmen")}
              </Link>
            </>
          ) : (
            <p>{tr("Noch keine Sätze gezählt.")}</p>
          )}
        </section>
      )}
    </div>
  );
}
