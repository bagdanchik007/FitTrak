import { useLanguage } from "../components/Language";
import { Link, Navigate } from "react-router-dom";
import { useResource } from "../hooks/useResource";
import { Feedback } from "../components/Feedback";
import { fetchNotifications } from "../api/notifications";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { isAuthenticated } from "../lib/auth";
import { EmptyState } from "../components/EmptyState";

export function Notifications() {
  const { t: tr } = useLanguage();

  useDocumentTitle(tr("Hinweise"));
  return isAuthenticated() ? <Inbox /> : <Navigate to="/login" replace />;
}
function Inbox() {
  const { t: tr } = useLanguage();

  const s = useResource(fetchNotifications);
  const items = s.data ?? [];
  return (
    <div className="fitness">
      <h1>{tr("Hinweise")}</h1>
      <Feedback state={s} />
      <ul className="space-y-2">
        {items.length === 0 && !s.pending && !s.error && (
          <li>
            <EmptyState
              title={tr("Keine neuen Hinweise")}
              hint="Neue Hinweise erscheinen hier."
            />
          </li>
        )}
        {items.map((n, i) => (
          <li
            key={`${n.kind}-${i}`}
            className="rounded-xl border border-slate-800 bg-slate-900/50 p-4"
          >
            <p className="text-xs uppercase tracking-wide text-slate-500">
              {n.kind === "goal"
                ? tr("Ziel")
                : n.kind === "streak"
                  ? tr("Trainingsserie")
                  : tr("Tipp")}
            </p>
            <Link
              className="inline-flex min-h-11 items-center font-bold text-brand-500"
              to={
                n.kind === "goal"
                  ? "/goals"
                  : n.kind === "streak"
                    ? "/templates"
                    : "/workouts"
              }
              state={n.kind === "tip" ? { create: true } : undefined}
            >
              {n.title} →
            </Link>
            <p className="text-sm text-slate-400">{n.body}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
