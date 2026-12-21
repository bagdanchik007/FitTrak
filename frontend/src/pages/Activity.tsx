import { displayDate } from "../lib/dates";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchActivity, type ActivityItem } from "../api/activity";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { isAuthenticated } from "../lib/auth";
import { EmptyState } from "../components/EmptyState";
import { ErrorBanner } from "../components/ErrorBanner";

export function Activity() {
  useDocumentTitle("Verlauf");
  const navigate = useNavigate();
  const [items, setItems] = useState<ActivityItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated()) {
      navigate("/login");
      return;
    }
    fetchActivity()
      .then(setItems)
      .catch((e) =>
        setError(e instanceof Error ? e.message : "Laden fehlgeschlagen"),
      );
  }, [navigate]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Verlauf</h1>
      <p className="text-sm text-slate-400">
        Letzte Trainings und Gewichtseinträge.
      </p>
      {error && (
        <ErrorBanner message={error} onDismiss={() => setError(null)} />
      )}
      <ul className="space-y-2">
        {items.length === 0 && !error && (
          <li>
            <EmptyState
              title="Noch keine Einträge"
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
              {item.type === "workout" ? "Training" : "Körpergewicht"}
            </p>
            <p className="font-medium">
              {item.type === "body_weight"
                ? Number(item.meta?.weight_kg).toLocaleString("de-DE") + " kg"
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
