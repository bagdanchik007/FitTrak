import { useLanguage } from "../components/Language";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Markdown from "react-markdown";
import gfm from "remark-gfm";
import {
  ArrowUp,
  Copy,
  Check,
  Plus,
  RefreshCw,
  Trash2,
  Sparkles,
  Moon,
  Sun,
  Utensils,
  Dumbbell,
  Leaf,
  History,
} from "lucide-react";
import { Navigate } from "react-router-dom";
import { isAuthenticated } from "../lib/auth";
import { apiFetch } from "../api/client";
import { ChatSession } from "../api/chat";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { TrainingTools } from "./TrainingTools";
import "./coach.css";

function CopyText({ text }: { text: string }) {
  const { t: tr } = useLanguage();
  const [status, set] = useState("");
  return (
    <button
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          set("Kopiert");
        } catch {
          set("Bitte Text manuell auswählen");
        }
        setTimeout(() => set(""), 2200);
      }}
    >
      {status ? <Check size={15} /> : <Copy size={15} />}
      {tr(status || "Kopieren")}
    </button>
  );
}
export function Coach() {
  const { t: tr } = useLanguage();

  useDocumentTitle(tr("FitTrack · KI-Coach"));
  const [session] = useState(
    () =>
      new ChatSession(
        (path, method) => apiFetch(path, { method }),
        (body) =>
          apiFetch<Response>("/ai/coach", {
            method: "POST",
            body: JSON.stringify(body),
          }),
      ),
  );
  const s = useSyncExternalStore(session.subscribe, session.snapshot);
  const [light, toggle] = useState(false);
  const feed = useRef<HTMLDivElement>(null),
    field = useRef<HTMLTextAreaElement>(null);
  const messages = s.chat?.messages ?? [];
  const signed = isAuthenticated();
  useEffect(() => {
    if (signed) void session.load();
  }, [session, signed]);
  useEffect(() => {
    const el = feed.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [s.chat, s.pending]);
  if (!signed) return <Navigate to="/login" replace />;
  const full = messages.length >= 200;
  return (
    <>
      <section
        className={"coach " + (light ? "day" : "")}
        aria-label={tr("KI-Chat")}
      >
        <header>
          <h1>
            <Sparkles size={20} /> {tr("FitTrack Coach")}
          </h1>
          <button
            aria-label={tr("Farbschema wechseln")}
            onClick={() => toggle(!light)}
          >
            {light ? <Moon /> : <Sun />}
          </button>
          <button disabled={s.busy} onClick={() => session.open("")}>
            <Plus size={18} /> {tr("Neuer Chat")}
          </button>
        </header>
        <nav>
          <History size={17} />
          <select
            aria-label={tr("Chatverlauf")}
            disabled={s.busy}
            value={s.chat?.id ?? ""}
            onChange={(e) => session.open(e.target.value)}
          >
            <option value="">{tr("Chatverlauf")}</option>
            {s.list.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
          {s.chat?.id && (
            <button
              disabled={s.busy}
              aria-label={tr("Chat löschen")}
              onClick={() => {
                if (confirm(tr("Diesen Chat endgültig löschen?")))
                  void session.remove();
              }}
            >
              <Trash2 size={17} />
            </button>
          )}
        </nav>
        <div className="conversation" ref={feed} role="log" aria-busy={s.busy}>
          {!messages.length && (
            <div className="welcome">
              <Sparkles size={34} />
              <h2>{tr("Was hast du heute vor?")}</h2>
              <p>
                {tr(
                  "Plane dein Training, finde neue Rezepte oder frag einfach drauflos.",
                )}
              </p>
              <div>
                {[
                  [Utensils, "Ein schnelles Abendessen mit 35 g Eiweiß"],
                  [Dumbbell, "Erstelle einen Trainingsplan für drei Tage"],
                  [Leaf, "Wie decke ich meinen Eisenbedarf?"],
                ].map(([Icon, label]) => (
                  <button
                    key={tr(String(label))}
                    disabled={s.busy}
                    onClick={() => {
                      session.change({ draft: tr(String(label)) });
                      field.current?.focus();
                    }}
                  >
                    <Icon size={20} />
                    {tr(String(label))}
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m, i) => (
            <article key={i} className={m.role}>
              {m.role === "user" ? (
                m.content
              ) : (
                <>
                  <strong>
                    <Sparkles size={16} /> FitTrack
                  </strong>
                  <Markdown
                    remarkPlugins={[gfm]}
                    skipHtml
                    components={{
                      img: () => null,
                      a: ({ children }) => <span>{children}</span>,
                      table: ({ children }) => (
                        <div className="scrolltable">
                          <table>{children}</table>
                        </div>
                      ),
                    }}
                  >
                    {m.content}
                  </Markdown>
                  <div className="actions">
                    <CopyText text={m.content} />
                    {i === messages.length - 1 && !s.busy && (
                      <button
                        disabled={!s.provider}
                        onClick={() => session.send(true)}
                      >
                        <RefreshCw size={15} /> {tr("Neu generieren")}
                      </button>
                    )}
                  </div>
                </>
              )}
            </article>
          ))}
          {s.busy && (
            <div className="thinking" role="status">
              {s.pending ? tr("Antwort entsteht") : tr("Lade Chat")}{" "}
              <span>•••</span>
            </div>
          )}
        </div>
        <footer>
          {s.error && (
            <p role="alert">
              {tr(s.error)}{" "}
              <button
                disabled={s.busy}
                onClick={() =>
                  s.chat?.id ? session.open(s.chat.id) : session.load()
                }
              >
                {tr("Neu laden")}
              </button>
            </p>
          )}
          {!s.provider && !s.busy && !s.error && (
            <p role="status">
              {tr(
                "Der Chat ist derzeit nicht verfügbar. Versuche es später erneut.",
              )}
            </p>
          )}
          {full && <p>{tr("Chat voll. Bitte einen neuen Chat starten.")}</p>}
          <label>
            <input
              type="checkbox"
              checked={s.fitness}
              disabled={s.busy}
              onChange={(e) => session.change({ fitness: e.target.checked })}
            />{" "}
            {tr("Einmal Tagesziele, Mahlzeiten, Aktivität und Gewicht teilen")}
          </label>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void session.send();
            }}
          >
            <textarea
              ref={field}
              maxLength={2000}
              rows={2}
              placeholder={tr("Nachricht an FitTrack …")}
              aria-label={tr("Nachricht")}
              disabled={s.busy || full}
              value={s.draft}
              onChange={(e) => session.change({ draft: e.target.value })}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing &&
                  matchMedia("(pointer:fine)").matches
                ) {
                  e.preventDefault();
                  if (!full) void session.send();
                }
              }}
            />
            <button
              type="submit"
              disabled={!s.provider || s.busy || !s.draft.trim() || full}
              aria-label={tr("Senden")}
            >
              <ArrowUp />
            </button>
          </form>
          <small>
            {s.provider || tr("KI")}{" "}
            {tr(
              "erhält die Nachricht und den jüngsten Verlauf, auch zuvor geteilte Angaben. Keine Diagnosen.",
            )}
            <br />
            {tr("FitTrack löscht Chats 90 Tage nach der letzten Antwort.")}
          </small>
        </footer>
      </section>
      <details className="my-4">
        <summary className="cursor-pointer py-3">
          {tr("Tageswerte und Trainingsvorschlag")}
        </summary>
        <TrainingTools />
      </details>
    </>
  );
}
