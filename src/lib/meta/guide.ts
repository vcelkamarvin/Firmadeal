/** Exact campaign routes; no fallbacks or arbitrary URL strings are sent. */
export const routes = {
  "/ebook/kostenlos": { country: "DE", role: "seller", arm: "free", market: "de", sample: "leseprobe" },
  "/ebook": { country: "DE", role: "seller", arm: "test", market: "de", sample: "leseprobe" },
  "/kaufguide/kostenlos": { country: "DE", role: "buyer", arm: "free", market: "buyer-de", sample: "example" },
  "/kaufguide": { country: "DE", role: "buyer", arm: "test", market: "buyer-de", sample: "example" },
  "/us/seller-guide/free": { country: "US", role: "seller", arm: "free", market: "us", sample: "sample" },
  "/us/seller-guide": { country: "US", role: "seller", arm: "test", market: "us", sample: "sample" },
  "/us/buyer-guide/free": { country: "US", role: "buyer", arm: "free", market: "buyer-us", sample: "example" },
  "/us/buyer-guide/start": { country: "US", role: "buyer", arm: "test", market: "buyer-us", sample: "example" },
} as const;
export type GuidePath = keyof typeof routes;
export type GuideMarket = (typeof routes)[GuidePath]["market"];
export type GuideEvent = "ViewContent" | "GuideSampleViewed" | "Lead" | "GuideTestCheckoutOpened" | "GuideTestPaymentConfirmed";
export type TestEvent = Extract<GuideEvent, "GuideTestCheckoutOpened" | "GuideTestPaymentConfirmed">;
export type Attribution = { source?: string; medium?: string; campaign?: string; adset?: string; ad?: string; fbc?: string };
export type Proof = { id: string; expires: number; sig: string };
export type GuideSignal = { name: GuideEvent; id: string; path: GuidePath; attribution: Attribution; proof?: Proof };
export const ORIGIN = "https://www.firmadeal.de";
export const CONSENT_COOKIE = "fd_meta_consent";
export const CONSENT_VERSION = "v1";
export const CONSENT_EVENT = "firmadeal:marketing-consent";
export const ATTR_STORAGE = "fd:meta:attribution:v1";
export const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const FBC = /^fb\.1\.[0-9]{13}\.[a-zA-Z0-9_-]{10,250}$/;
export const FBP = /^fb\.1\.[0-9]{13}\.[0-9]{1,24}$/;
const DIGITS = /^[0-9]{1,24}$/;
const sources = new Set(["facebook", "instagram", "meta", "fb", "ig"]);
const mediums = new Set(["paid_social", "social", "cpc", "paid"]);
export function guidePath(path: string): GuidePath | null {
  return Object.prototype.hasOwnProperty.call(routes, path) ? path as GuidePath : null;
}
export function eventAllowed(path: GuidePath, name: unknown): name is GuideEvent {
  return name === "ViewContent" || name === "GuideSampleViewed" ||
    (routes[path].arm === "free" ? name === "Lead" : name === "GuideTestCheckoutOpened" || name === "GuideTestPaymentConfirmed");
}
export function cookieValue(raw: string, key: string): string | undefined {
  return raw.split(";").map(s => s.trim()).find(s => s.startsWith(key + "="))?.slice(key.length + 1);
}
export function marketingConsent(raw: string): boolean {
  return cookieValue(raw, CONSENT_COOKIE) === CONSENT_VERSION + ".yes";
}
export function cleanAttribution(input: unknown): Attribution {
  if (!input || typeof input !== "object") return {};
  const raw = input as Record<string, unknown>, out: Attribution = {};
  if (typeof raw.source === "string" && sources.has(raw.source)) out.source = raw.source;
  if (typeof raw.medium === "string" && mediums.has(raw.medium)) out.medium = raw.medium;
  for (const k of ["campaign", "adset", "ad"] as const) {
    if (typeof raw[k] === "string" && DIGITS.test(raw[k])) out[k] = raw[k];
  }
  if (typeof raw.fbc === "string" && FBC.test(raw.fbc)) out.fbc = raw.fbc;
  return out;
}
/** Capture only known source/medium and numeric Meta IDs. No arbitrary UTM text. */
export function attributionFromQuery(query: string, now: number): Attribution {
  const p = new URLSearchParams(query), click = p.get("fbclid");
  return cleanAttribution({
    source: p.get("utm_source"), medium: p.get("utm_medium"),
    campaign: p.get("utm_campaign"), adset: p.get("utm_term"), ad: p.get("utm_content"),
    fbc: click && /^[a-zA-Z0-9_-]{10,250}$/.test(click) ? "fb.1." + now + "." + click : undefined,
  });
}
export function dimensions(path: GuidePath, attribution: Attribution) {
  const r = routes[path], a = cleanAttribution(attribution);
  return {
    content_ids: ["guide48-" + r.market],
    content_type: "product",
    guide_country: r.country,
    guide_role: r.role,
    guide_arm: r.arm,
    guide_experiment: "guide_offer_" + r.country.toLowerCase() + "_" + r.role,
    ...(a.source ? { utm_source: a.source } : {}),
    ...(a.medium ? { utm_medium: a.medium } : {}),
    ...(a.campaign ? { campaign_id: a.campaign } : {}),
    ...(a.adset ? { adset_id: a.adset } : {}),
    ...(a.ad ? { ad_id: a.ad } : {}),
  };
}
