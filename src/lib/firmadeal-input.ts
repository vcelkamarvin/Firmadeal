export const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function safeReturn(raw: string | null | undefined, fallback = "/dashboard") {
  if (!raw?.startsWith("/") || /^\/[\\/]/.test(raw) || /[\\\u0000-\u0020]/.test(raw)) return fallback;
  const url = new URL(raw, "https://www.firmadeal.de");
  return url.origin === "https://www.firmadeal.de" ? url.pathname + url.search : fallback;
}

export function boundedText(value: unknown, limit: number) {
  return typeof value === "string" ? value.trim().slice(0, limit) : "";
}

export function optionalInt(value: unknown, max: number, min = 1) {
  if ((typeof value !== "string" && typeof value !== "number") || !/^\d+$/.test(String(value))) return null;
  const amount = Number(value);
  return Number.isSafeInteger(amount) && amount >= min && amount <= max ? amount : null;
}
