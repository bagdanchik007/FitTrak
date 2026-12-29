import { useLanguage } from "./Language";
type Props = { label: string; value: string | number; hint?: string };

export function StatCard({ label, value, hint }: Props) {
  const { t: tr } = useLanguage();

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <p className="text-xs uppercase tracking-wide text-slate-500">
        {tr(label)}
      </p>
      <p className="mt-1 text-2xl font-semibold text-brand-500">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{tr(hint)}</p>}
    </div>
  );
}
