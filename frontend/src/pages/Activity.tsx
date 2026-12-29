import { useLanguage } from "../components/Language";
import { Navigate } from "react-router-dom";
import { useResource } from "../hooks/useResource";
import { Feedback } from "../components/Feedback";
import { useState } from "react";
import { fetchActivity } from "../api/activity";
import { displayDate } from "../lib/dates";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { isAuthenticated } from "../lib/auth";
import { EmptyState } from "../components/EmptyState";

export function Activity() {
  const { t: tr } = useLanguage();

  useDocumentTitle(tr("Verlauf"));
  return isAuthenticated() ? <Feed /> : <Navigate to="/login" replace />;
}
function Feed() {
  const { t: tr, lang } = useLanguage();

  const [filter, choose] = useState("");
  const s = useResource(() => fetchActivity(20, filter), filter);
  const items = s.data ?? [];
  return (
    <div className="fitness">
      <div className="row">
        <h1>{tr("Verlauf")}</h1>
        <label>
          {tr("Einträge")}
          <select value={filter} onChange={(e) => choose(e.target.value)}>
            <option value="">{tr("Alle")}</option>
            <option value="workout">{tr("Trainings")}</option>
            <option value="body_weight">{tr("Körpergewicht")}</option>
          </select>
        </label>
      </div>
      <Feedback state={s} />
      <ul className="space-y-2">
        {items.length === 0 && !s.error && !s.pending && (
          <li>
            <EmptyState
              title={tr("Noch keine Einträge")}
              hint="Hier erscheinen deine Trainings und Gewichtseinträge."
            />
          </li>
        )}
        {items.map((item, i) => (
          <li
            key={`${item.type}-${item.occurred_on}-${i}`}
            className="rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-3"
          >
            <p className="text-xs uppercase tracking-wide text-slate-500">
              {item.type === "workout" ? tr("Training") : tr("Körpergewicht")}
            </p>
            <p className="font-medium">
              {item.type === "body_weight"
                ? Number(item.meta?.weight_kg).toLocaleString(lang) + " kg"
                : item.title}
            </p>
            <p className="text-xs text-slate-500">
              {displayDate(item.occurred_on)}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
