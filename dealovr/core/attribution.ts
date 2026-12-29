// Fixed pilot allowlist: don't retain arbitrary query values, click IDs or PII.
const campaign = {
  utm_source: "instagram",
  utm_medium: "organic_story",
  utm_campaign: "us_seller_pilot",
} as const;
const windowMs = 7 * 86400000;
export type Pilot = typeof campaign & {
  utm_content: string;
  pilot_first_seen: string;
};
export function validPilot(
  value: unknown,
  now = Date.now(),
): Pilot | undefined {
  if (!value || typeof value !== "object") return;
  const item = value as Record<string, unknown>;
  if (
    !Object.entries(campaign).every(([key, match]) => item[key] === match) ||
    typeof item.utm_content !== "string" ||
    !/^us0[1-5][ab]$/.test(item.utm_content) ||
    typeof item.pilot_first_seen !== "string" ||
    !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(item.pilot_first_seen)
  )
    return;
  const seen = Date.parse(item.pilot_first_seen);
  if (!Number.isFinite(seen) || seen > now || now - seen >= windowMs) return;
  return {
    ...campaign,
    utm_content: item.utm_content,
    pilot_first_seen: item.pilot_first_seen,
  };
}

export function taggedPilot(search: string, now = Date.now()) {
  const params = new URLSearchParams(search);
  const fields: Record<string, string> = {};
  for (const key of [...Object.keys(campaign), "utm_content"]) {
    if (params.getAll(key).length !== 1) return;
    fields[key] = params.get(key)!;
  }
  return validPilot(
    { ...fields, pilot_first_seen: new Date(now).toISOString() },
    now,
  );
}
