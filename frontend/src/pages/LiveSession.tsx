import { useEffect, useRef, useState } from "react";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { useNavigate } from "react-router-dom";
import { openLiveSessionSocket } from "../api/live";
import { isAuthenticated } from "../lib/auth";
import { Badge } from "../components/Badge";
import { formatMmss } from "../lib/formatMmss";

export function LiveSession() {
  useDocumentTitle("Live");
  const navigate = useNavigate();
  const [exercise, select] = useState("Bankdrücken");
  const [seconds, tick] = useState(0);
  const events: Record<string, string> = {
    started: "Gestartet",
    set_logged: "Satz erfasst",
    ended: "Beendet",
    exercise_changed: "Übung gewechselt",
    connected: "Verbunden",
  };
  const [status, setStatus] = useState("disconnected");
  const [session, setSession] = useState<Record<string, unknown> | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!isAuthenticated()) {
      navigate("/login");
      return;
    }
    const ws = openLiveSessionSocket();
    if (!ws) return;
    wsRef.current = ws;
    ws.onopen = () => setStatus("connected");
    ws.onclose = () => setStatus("disconnected");
    ws.onmessage = (ev) => {
      try {
        const data = JSON.parse(ev.data);
        setLog((prev) =>
          [
            events[data.session?.last_event] ??
              events[data.type] ??
              "Aktualisiert",
            ...prev,
          ].slice(0, 20),
        );
        if (data.session) setSession(data.session);
      } catch {
        /* ignore */
      }
    };
    return () => ws.close();
  }, [navigate]);

  useEffect(() => {
    if (status !== "connected" || session?.last_event === "ended") return;
    const timer = setInterval(() => tick((x) => x + 1), 1000);
    return () => clearInterval(timer);
  }, [status, session?.last_event]);
  function send(event: string, extra: Record<string, unknown> = {}) {
    wsRef.current?.send(JSON.stringify({ event, ...extra }));
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Live-Training</h1>
        <p className="text-sm text-slate-400">
          Verbindung{" "}
          <span className="text-brand-500">
            <Badge tone={status === "connected" ? "success" : "muted"}>
              {status === "connected" ? "Verbunden" : "Getrennt"}
            </Badge>{" "}
            · Dauer {formatMmss(seconds)}
          </span>
        </p>
      </div>
      <p className="muted">
        Live-Anzeige für diese Sitzung. Dauerhaft speicherst du deine Sätze
        unter Trainings.
      </p>
      <label>
        Übung
        <input
          className="field"
          value={exercise}
          onChange={(e) => select(e.target.value)}
        />
      </label>
      <fieldset
        disabled={status !== "connected" || !exercise.trim()}
        className="flex flex-wrap gap-2 disabled:opacity-50"
      >
        <button
          type="button"
          className="rounded-lg bg-brand-600 px-3 py-2 text-sm"
          onClick={() => send("set_logged", { exercise_name: exercise })}
        >
          Satz zählen
        </button>
        <button
          type="button"
          className="rounded-lg border border-slate-700 px-3 py-2 text-sm"
          onClick={() => send("exercise_changed", { exercise_name: exercise })}
        >
          Übung wechseln
        </button>
        <button
          type="button"
          className="rounded-lg border border-slate-700 px-3 py-2 text-sm"
          onClick={() => send("ended")}
        >
          Training beenden
        </button>
      </fieldset>
      {session && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-sm">
          <p>Sätze {String(session.set_count ?? 0)}</p>
          <p>Übung {String(session.exercise_name ?? "—")}</p>
          <p>Zuletzt {events[String(session.last_event)] ?? "—"}</p>
        </div>
      )}
      <div>
        <p className="text-xs uppercase text-slate-500 mb-2">Verlauf</p>
        <ul className="space-y-1 font-mono text-xs text-slate-400">
          {log.map((line, i) => (
            <li key={i} className="truncate">
              {line}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
