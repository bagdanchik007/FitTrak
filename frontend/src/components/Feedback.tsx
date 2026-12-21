import { ErrorBanner } from "./ErrorBanner";
export function Feedback({
  state: s,
}: {
  state: {
    error: string;
    pending: boolean;
    saving: boolean;
    notice: string;
    reload: () => Promise<void>;
  };
}) {
  return (
    <>
      <p className="text-sm text-emerald-300 empty:hidden" role="status">
        {s.saving
          ? "Wird gespeichert …"
          : s.pending
            ? "Wird geladen …"
            : s.notice}
      </p>
      {s.error && (
        <div className="space-y-2">
          <ErrorBanner message={s.error} />
          <button type="button" className="secondary" onClick={s.reload}>
            Erneut laden
          </button>
        </div>
      )}
    </>
  );
}
export function Pager({
  page,
  move,
  more,
}: {
  page: number;
  move: (n: number) => void;
  more: boolean;
}) {
  return page || more ? (
    <div className="row">
      <button
        className="secondary"
        disabled={!page}
        onClick={() => move(page - 1)}
      >
        Zurück
      </button>
      <span>Seite {page + 1}</span>
      <button
        className="secondary"
        disabled={!more}
        onClick={() => move(page + 1)}
      >
        Weiter
      </button>
    </div>
  ) : null;
}
