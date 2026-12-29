import { useLanguage } from "./Language";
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
  const { t: tr } = useLanguage();

  return (
    <>
      <p className="text-sm text-brand-700 empty:hidden" role="status">
        {s.saving
          ? tr("Wird gespeichert …")
          : s.pending
            ? tr("Wird geladen …")
            : tr(s.notice)}
      </p>
      {s.error && (
        <div className="space-y-2">
          <ErrorBanner message={tr(s.error)} />
          <button type="button" className="secondary" onClick={s.reload}>
            {tr("Erneut laden")}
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
  const { t: tr } = useLanguage();

  return page || more ? (
    <div className="row">
      <button
        className="secondary"
        disabled={!page}
        onClick={() => move(page - 1)}
      >
        {tr("Zurück")}
      </button>
      <span>
        {tr("Seite")} {page + 1}
      </span>
      <button
        className="secondary"
        disabled={!more}
        onClick={() => move(page + 1)}
      >
        {tr("Weiter")}
      </button>
    </div>
  ) : null;
}
