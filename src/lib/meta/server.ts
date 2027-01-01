import { createHmac, timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";
import { guides } from "../guide-checkout";
import { ORIGIN, ID, FBP, cookieValue, marketingConsent, cleanAttribution, dimensions, eventAllowed, guidePath, routes } from "./guide";
import type { GuideMarket, GuideSignal, TestEvent, Proof } from "./guide";

type Env = Record<string, string | undefined>;
export function metaConfig(env: Env) {
  const dataset = env.FD_META_DATASET_ID || "", token = env.FD_META_CAPI_TOKEN || "";
  const signing = env.FD_META_SIGNING_KEY || "", version = env.FD_META_GRAPH_VERSION || "";
  // No preview or test-mode traffic to Meta; explicit release gate only.
  if (env.VERCEL_ENV !== "production" || env.FD_META_MODE !== "live" ||
      env.FD_META_REVIEWED !== "yes" || !/^\d{5,30}$/.test(dataset) ||
      !token || signing.length < 32 || !/^v\d{2}\.0$/.test(version)) return null;
  return { dataset, token, signing, version };
}
function mac(key: string, value: string) {
  return createHmac("sha256", key).update(value).digest("hex");
}
function uuidFromHex(hex: string) {
  return [hex.slice(0,8), hex.slice(8,12), "4"+hex.slice(13,16), "a"+hex.slice(17,20), hex.slice(20,32)].join("-");
}
/** receipt is a Stripe server-validated signed reference; never transmitted to Meta. */
export function createTestProof(key: string, market: GuideMarket, name: TestEvent, receipt: string, now = Date.now()): Proof {
  const id = uuidFromHex(mac(key, "event:" + market + ":" + name + ":" + receipt));
  const expires = now + 15 * 60_000;
  return { id, expires, sig: mac(key, "proof:" + market + ":" + name + ":" + id + ":" + expires) };
}
export function verifyTestProof(key: string, market: GuideMarket, name: TestEvent, proof: unknown, id: string, now = Date.now()): boolean {
  if (!proof || typeof proof !== "object") return false;
  const p = proof as Partial<Proof>;
  if (p.id !== id || !ID.test(id) || typeof p.expires !== "number" || !Number.isSafeInteger(p.expires) ||
      p.expires < now || p.expires > now + 15 * 60_000 || typeof p.sig !== "string" || !/^[a-f0-9]{64}$/.test(p.sig)) return false;
  return timingSafeEqual(Buffer.from(p.sig,"hex"), Buffer.from(mac(key, "proof:" + market + ":" + name + ":" + id + ":" + p.expires),"hex"));
}
export function testMeasurement(req: Request, market: GuideMarket, name: TestEvent, receipt: string) {
  try {
    const config = metaConfig(process.env);
    if (!config || !marketingConsent(req.headers.get("cookie") || "")) return undefined;
    const guide = guides[market];
    return { ...createTestProof(config.signing, market, name, receipt), currency: guide.currency.toUpperCase(), test_amount: guide.amount / 100, test_mode: true };
  } catch { return undefined; } // Telemetry must not block Stripe or PDF access.
}
export function validSignal(input: unknown, signing: string): GuideSignal | null {
  if (!input || typeof input !== "object") return null;
  const v = input as Record<string, unknown>;
  const path = typeof v.path === "string" ? guidePath(v.path) : null;
  if (!path || !eventAllowed(path, v.name) || typeof v.id !== "string" || !ID.test(v.id)) return null;
  if (v.name === "GuideTestCheckoutOpened" || v.name === "GuideTestPaymentConfirmed") {
    if (!verifyTestProof(signing, routes[path].market, v.name, v.proof, v.id)) return null;
  }
  return { path, name: v.name, id: v.id, attribution: cleanAttribution(v.attribution) };
}
export function serverDimensions(e: GuideSignal) {
  const base = dimensions(e.path, e.attribution);
  // No Purchase or real value: Stripe guide flow only ever uses sandbox credentials.
  if (e.name === "GuideTestCheckoutOpened" || e.name === "GuideTestPaymentConfirmed") {
    const guide = guides[routes[e.path].market];
    return { ...base, currency: guide.currency.toUpperCase(), test_amount: guide.amount / 100, test_mode: true };
  }
  return base;
}
export function capiEvent(signal: GuideSignal, request: Request, now = Date.now()) {
  const cookie = request.headers.get("cookie") || "";
  const fbp = cookieValue(cookie,"_fbp"), fbc = signal.attribution.fbc;
  const ip = (request.headers.get("x-vercel-forwarded-for") || "").split(",")[0].trim();
  const ua = request.headers.get("user-agent")?.slice(0,512);
  if (!ua || (!isIP(ip) && !(fbp && FBP.test(fbp)) && !fbc)) return null;
  return {
    event_name: signal.name, event_id: signal.id, event_time: Math.floor(now/1000),
    action_source: "website", event_source_url: ORIGIN + signal.path,
    user_data: { client_user_agent: ua, ...(isIP(ip) ? { client_ip_address: ip } : {}),
      ...(fbp && FBP.test(fbp) ? { fbp } : {}), ...(fbc ? { fbc } : {}) },
    custom_data: serverDimensions(signal),
  };
}
export async function forwardMeta(request: Request, env: Env, send: typeof fetch = fetch) {
  const reply = (status: number) => new Response(null, {status, headers: {"Cache-Control":"no-store"}});
  const config = metaConfig(env);
  if (!config) return reply(204);
  if (request.headers.get("origin") !== ORIGIN || request.headers.get("sec-fetch-site") !== "same-origin" ||
      !marketingConsent(request.headers.get("cookie") || "")) return reply(403);
  if (!request.headers.get("content-type")?.startsWith("application/json") ||
      Number(request.headers.get("content-length")) > 2048) return reply(400);
  try {
    const raw = await request.text();
    if (raw.length > 2048) return reply(413);
    const signal = validSignal(JSON.parse(raw), config.signing);
    if (!signal) return reply(400);
    const data = capiEvent(signal, request);
    if (!data) return reply(422);
    const res = await send("https://graph.facebook.com/" + config.version + "/" + config.dataset + "/events", {
      method:"POST", headers:{"Content-Type":"application/json","Authorization":"Bearer " + config.token},
      body: JSON.stringify({data:[data]}), cache:"no-store", redirect:"error", signal:AbortSignal.timeout(4000),
    });
    if (!res.ok) return reply(503);
    const result = await res.json();
    return reply(result.events_received === 1 ? 204 : 503);
  } catch { return reply(503); } // Never log event payload, headers or Meta response.
}
