export function toInputDate(d: Date = new Date()): string {
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}

export function displayDate(value: string) {
  return new Date(
    value.length === 10 ? value + "T12:00" : value,
  ).toLocaleDateString("de-DE");
}
