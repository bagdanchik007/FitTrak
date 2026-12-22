/** OFF values have at most five decimal places, input has at most two.
 * Scale integers so the preview rounds half up like the server. */
export function displayNutrient(
  n: number | null,
  kcal: boolean,
  quantity?: number,
) {
  if (n == null) return "k. A.";
  if (quantity !== undefined && !(quantity > 0 && quantity <= 10000))
    return "–";
  let value = n;
  if (quantity !== undefined) {
    const base = Math.round(n * 100000);
    const hundredths = Math.round(quantity * 100);
    const divisor = kcal ? 1000000000 : 10000000;
    value = Math.round((base * hundredths) / divisor) / (kcal ? 1 : 100);
  }
  return (
    value.toLocaleString("de-DE", { maximumFractionDigits: 5 }) +
    (kcal ? " kcal" : " g")
  );
}
