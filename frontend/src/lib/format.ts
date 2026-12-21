export function formatKg(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return "—";
  return `${value.toLocaleString("de-DE", { maximumFractionDigits: 2 })} kg`;
}

export function formatMinutes(value: number | null | undefined): string {
  if (value == null) return "—";
  return `${value} min`;
}
