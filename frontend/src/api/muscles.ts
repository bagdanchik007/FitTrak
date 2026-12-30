import type { Load } from "./load";

// Use calendar dates from the report, never the phone clock or elapsed hours.
export function recovery(
  m: Load,
  asOf: string,
  period: number,
  locale: string,
  t: (s: string) => string,
) {
  const end = Date.parse(asOf + "T00:00:00Z");
  const last = m.last ? Date.parse(m.last + "T00:00:00Z") : NaN;
  const days = (end - last) / 86400000;
  const span = m.span_days ?? period;
  const rest =
    Number.isInteger(days) && days >= 0 && m.sets > 0
      ? restLabel({ rest_days: days }, t)
      : t("Für diese Gruppe fehlen im Zeitraum Daten zur Erholung.");
  const weekday = new Intl.DateTimeFormat(locale, {
    weekday: "short",
    timeZone: "UTC",
  });
  return {
    rest,
    count: span ? m.days + " / " + span : String(m.days),
    weekly:
      span >= 7
        ? ((m.days * 7) / span).toLocaleString(locale, {
            maximumFractionDigits: 2,
          })
        : "—",
    week:
      Number.isFinite(end) && m.recent_sets?.length === 7
        ? m.recent_sets.map((sets, i) => ({
            label: weekday.format(end - (6 - i) * 86400000),
            sets,
          }))
        : [],
  };
}
export function restLabel(
  m: { rest_days: number },
  t: (s: string) => string = (s) => s,
) {
  if (!m.rest_days) return t("Heute trainiert");
  return m.rest_days === 1
    ? t("Gestern trainiert")
    : t("Vor # Tagen trainiert").replace("#", String(m.rest_days));
}
