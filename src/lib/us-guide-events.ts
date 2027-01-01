export function parseUSGuideEvent(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const data = value as Record<string, unknown>;
  if (Object.keys(data).sort().join(",") !== "event,variant") return null;
  const { event, variant } = data;
  if (variant !== "paid" && variant !== "free") return null;
  if (event !== "page_view" && !(variant === "paid" && event === "checkout_open") && !(variant === "free" && event === "free_request")) return null;
  return {variant, event};
}
