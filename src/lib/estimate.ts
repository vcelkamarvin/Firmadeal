// German whole euros. The ceiling is an input guard, not a market calibration.
export function euros(raw: string) {
  const s = raw.trim();
  if (!/^(?:[1-9]\d*|[1-9]\d{0,2}(?:\.\d{3})+)(?:,00)?$/.test(s)) return null;
  const value = Number(s.replaceAll(".", "").replace(",00", ""));
  return value <= 999999999999 ? value : null;
}
export function rounded(value: number) {
  return Number(value.toPrecision(2)).toLocaleString("de-DE") + " €";
}
