import { Fragment, useState, type ReactNode } from "react";
import {
  labels,
  initial,
  readOrder,
  move,
  type Section,
} from "../api/dashboardOrder";

export function DashboardOrder({
  account,
  blocks,
}: {
  account: string;
  blocks: Record<Section, ReactNode>;
}) {
  const storage = account + ".order";
  const [error, fail] = useState(false);
  const [order, set] = useState(() => {
    try {
      return readOrder(localStorage.getItem(storage));
    } catch {
      return initial;
    }
  });
  function update(next: Section[]) {
    try {
      localStorage.setItem(storage, JSON.stringify(next));
      set(next);
      fail(false);
    } catch {
      fail(true);
    }
  }
  return (
    <>
      <details>
        <summary className="cursor-pointer py-3 text-sm">
          Übersicht anpassen
        </summary>
        <div className="panel">
          {order.map((id, i) => (
            <div key={id} className="flex items-center gap-2">
              <span className="flex-1">{labels[id]}</span>
              {([-1, 1] as const).map((delta) => (
                <button
                  key={delta}
                  className="secondary min-h-11 min-w-11"
                  aria-label={
                    labels[id] + (delta < 0 ? " nach oben" : " nach unten")
                  }
                  disabled={!order[i + delta]}
                  onClick={() => update(move(order, i, delta))}
                >
                  {delta < 0 ? "↑" : "↓"}
                </button>
              ))}
            </div>
          ))}
          <button className="secondary" onClick={() => update(initial)}>
            Reihenfolge zurücksetzen
          </button>
          {error && (
            <p role="alert">Einstellungen konnten nicht gespeichert werden.</p>
          )}
        </div>
      </details>
      {order.map((id) => (
        <Fragment key={id}>{blocks[id]}</Fragment>
      ))}
    </>
  );
}
