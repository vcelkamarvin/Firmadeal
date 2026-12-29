import { ATTR_STORAGE, CONSENT_COOKIE, CONSENT_EVENT, CONSENT_VERSION, ID, attributionFromQuery, cleanAttribution, cookieValue, dimensions, guidePath, marketingConsent, routes } from "./guide";
import type { Attribution, GuideEvent, GuidePath, Proof } from "./guide";

type Measurement = Proof & { currency: "EUR" | "USD"; test_amount: number; test_mode: true };
type Pixel = ((...args: unknown[]) => void) & { callMethod?: (...args: unknown[]) => void; queue?: unknown[][]; push?: Pixel; loaded?: boolean; version?: string };
type PixelWindow = Window & {fbq?: Pixel; _fbq?: Pixel};
let pixelOwner: Pixel | undefined;
let pixelReady = false, pixelInitialized = false;
let pixelWait: Promise<boolean> | undefined;
let generation = 0;
const seenTests = new Set<string>();
const TEST_STORAGE = "fd:meta:test-events:v1";

function safeGet(key: string) { try { return localStorage.getItem(key); } catch { return null; } }
export function hasMarketingConsent() {
  return marketingConsent(document.cookie) && safeGet("cookie_consent") === "all";
}
export function clearMarketingData() {
  seenTests.clear();
  try { sessionStorage.removeItem(ATTR_STORAGE); sessionStorage.removeItem(TEST_STORAGE); } catch {}
  for (const key of ["_fbp","_fbc"]) {
    document.cookie = key + "=; Max-Age=0; Path=/; SameSite=Lax";
    if (location.hostname.endsWith(".firmadeal.de") || location.hostname === "firmadeal.de")
      document.cookie = key + "=; Max-Age=0; Path=/; Domain=.firmadeal.de; SameSite=Lax; Secure";
  }
}
function stopPixel() {
  generation++;
  if (pixelReady && pixelInitialized) { try { pixelOwner?.("consent","revoke"); } catch {} }
}
export function setMarketingConsent(accept: boolean) {
  // Separate versioned marketing consent from the pre-existing generic choice.
  try { localStorage.setItem("cookie_consent", accept ? "all" : "necessary"); } catch {}
  document.cookie = CONSENT_COOKIE + "=" + CONSENT_VERSION + (accept ? ".yes" : ".no") +
    "; Path=/; Max-Age=15552000; SameSite=Lax" + (location.protocol === "https:" ? "; Secure" : "");
  if (!accept) { stopPixel(); clearMarketingData(); }
  window.dispatchEvent(new Event(CONSENT_EVENT));
  window.dispatchEvent(new StorageEvent("storage", { key: "cookie_consent", newValue: accept ? "all" : "necessary" }));
}
export function hasCookieChoice() {
  const v = cookieValue(document.cookie, CONSENT_COOKIE);
  return (v === CONSENT_VERSION + ".yes" && safeGet("cookie_consent") === "all") ||
    (v === CONSENT_VERSION + ".no" && safeGet("cookie_consent") === "necessary");
}
function getAttribution(): Attribution {
  let prev: Attribution = {};
  try { prev = cleanAttribution(JSON.parse(sessionStorage.getItem(ATTR_STORAGE) || "{}")); } catch {}
  const incoming = attributionFromQuery(location.search, Date.now());
  const a = Object.keys(incoming).length ? incoming : prev;
  try { sessionStorage.setItem(ATTR_STORAGE, JSON.stringify(a)); } catch {}
  return a;
}
function safePixelLocation(path: GuidePath) {
  if (location.pathname !== path || location.search) return false;
  const hash = location.hash;
  if (hash && !["#leseprobe","#anfordern","#sample","#offer","#example"].includes(hash)) return false;
  if (!document.referrer) return true;
  try {
    const r = new URL(document.referrer);
    return !r.search && !r.hash && !r.username && !r.password &&
      (r.pathname === "/" || r.origin === location.origin && !!guidePath(r.pathname));
  } catch { return false; }
}
function cleanPixelLocation(path: GuidePath) {
  // The tracking SDK can read window.location; keep only the canonical path and known section anchors.
  // Never send arbitrary query strings or hashes; do not touch any non-guide routes.
  if (location.pathname !== path) return false;
  const hash = ["#leseprobe","#anfordern","#sample","#offer","#example"].includes(location.hash) ? location.hash : "";
  if (location.search || hash !== location.hash) {
    try { history.replaceState(history.state, "", path + hash); } catch { return false; }
  }
  return safePixelLocation(path);
}
function startPixel(): Promise<boolean> {
  const w = window as PixelWindow;
  if (pixelReady) return Promise.resolve(true);
  if (pixelWait) return pixelWait;
  if (w.fbq && w.fbq !== pixelOwner) return Promise.resolve(false);
  pixelWait = new Promise<boolean>(resolve => {
    const fn = ((...args: unknown[]) => { if (fn.callMethod) fn.callMethod.apply(fn,args); else fn.queue!.push(args); }) as Pixel;
    fn.queue = []; fn.push = fn; fn.loaded = true; fn.version = "2.0";
    pixelOwner = fn; w.fbq = fn; w._fbq = fn;
    const script = document.createElement("script"); script.async = true;
    script.src = "https://connect.facebook.net/en_US/fbevents.js";
    script.referrerPolicy = "no-referrer";
    const timer = window.setTimeout(() => fail(), 5000);
    function fail() {
      window.clearTimeout(timer); script.onload = null; script.onerror = null; script.remove();
      if (w.fbq === fn) delete w.fbq;
      if (w._fbq === fn) delete w._fbq;
      pixelOwner = undefined; pixelWait = undefined;
      resolve(false);
    }
    script.onerror = fail;
    script.onload = () => { window.clearTimeout(timer); pixelReady = true; resolve(true); };
    document.head.appendChild(script);
  });
  return pixelWait;
}
function measurement(value: unknown): Measurement | null {
  if (!value || typeof value !== "object") return null;
  const p = value as Partial<Measurement>;
  if (typeof p.id !== "string" || !ID.test(p.id) || typeof p.expires !== "number" ||
      typeof p.sig !== "string" || !/^[a-f0-9]{64}$/.test(p.sig) || p.test_mode !== true ||
      (p.currency !== "EUR" && p.currency !== "USD") || typeof p.test_amount !== "number" || !Number.isFinite(p.test_amount) || p.test_amount <= 0) return null;
  return p as Measurement;
}
/** Captures exact successful existing fetches. No email, receipt or client secret is recorded. */
function watchedRequest(path: GuidePath, input: RequestInfo | URL, init?: RequestInit): "lead" | "start" | "status" | null {
  if (typeof input !== "string" || init?.method?.toUpperCase() !== "POST") return null;
  const route = routes[path];
  if (route.arm === "free" && input === (route.role === "buyer" ? "/api/buyer-book" : "/api/buch") && typeof init.body === "string") {
    try {
      // Read only operation discriminator; never copy or forward submitted fields.
      const { action, variant, market } = JSON.parse(init.body);
      if (action === "request" && variant === "free" &&
          (market === route.country.toLowerCase() || market === undefined && route.market === "de")) return "lead";
    } catch {}
  }
  if (route.arm === "test" && input === "/api/guide-test" && init.body instanceof URLSearchParams) {
    const action = init.body.get("action");
    if (init.body.get("market") === route.market && (action === "start" || action === "status")) return action;
  }
  return null;
}
export function installGuideTracking(dataset: string, pathname: string): () => void {
  const path = guidePath(pathname);
  if (!path || !/^\d{5,30}$/.test(dataset)) { stopPixel(); return () => {}; }
  const route = routes[path], originalFetch = window.fetch;
  let alive = true, consent = false, view = false, sample = false;
  let attribution: Attribution = {}, pending: Measurement | null = null;
  let observing: HTMLElement | null = null;
  const active = () => alive && consent && hasMarketingConsent() && location.pathname === path;
  function emit(name: GuideEvent, m?: Measurement) {
    if (!active()) return;
    if (m) {
      try {
        const previous: unknown = JSON.parse(sessionStorage.getItem(TEST_STORAGE) || "[]");
        if (Array.isArray(previous)) for (const id of previous.slice(-500)) if (typeof id === "string" && ID.test(id)) seenTests.add(id);
      } catch {}
      if (seenTests.has(m.id)) return;
      seenTests.add(m.id);
      if (seenTests.size > 500) seenTests.delete(seenTests.values().next().value!);
      try { sessionStorage.setItem(TEST_STORAGE,JSON.stringify([...seenTests])); } catch {}
    }
    let id: string;
    try { id = m?.id || crypto.randomUUID(); } catch { return; }
    const proof = m ? { id, expires: m.expires, sig: m.sig } : undefined;
    const data = { ...dimensions(path!, attribution), ...(m ? { currency:m.currency, test_amount:m.test_amount, test_mode:true } : {}) };
    // CAPI signal is asynchronous; independent of checkout, PDF and lead response.
    try {
      void originalFetch.call(window, "/api/meta/events", {
        method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({name,id,path,attribution,proof}),
        cache:"no-store", credentials:"same-origin", referrerPolicy:"no-referrer", keepalive:true,
      }).catch(() => {});
    } catch {}
    if (!safePixelLocation(path!)) return;
    const currentGeneration = generation;
    void startPixel().then(ready => {
      if (!ready || !active() || generation !== currentGeneration || !safePixelLocation(path!)) return;
      try {
        if (!pixelInitialized) {
          pixelOwner?.("set","autoConfig",false,dataset);
          pixelOwner?.("init",dataset);
          pixelInitialized = true;
        }
        pixelOwner?.("consent","grant");
        pixelOwner?.(name === "ViewContent" || name === "Lead" ? "track" : "trackCustom", name, data, {eventID:id});
      } catch {}
    }).catch(() => {});
  }
  const intersection = new IntersectionObserver(entries => {
    if (!active() || sample) return;
    if (entries.some(e => e.isIntersecting && e.intersectionRect.height >= 20)) {
      sample = true; emit("GuideSampleViewed"); intersection.disconnect();
    }
  }, {threshold:[0,0.01]});
  function inspect() {
    if (!active()) return;
    if (!sample) {
      const node = document.getElementById(route.sample);
      if (node && node !== observing) { intersection.disconnect(); observing = node; intersection.observe(node); }
    }
    if (!pending) return;
    const dialog = Array.from(document.querySelectorAll<HTMLDialogElement>("dialog[open]")).find(
      d => d.getAttribute("aria-label") === "Stripe test mode · No charge" || d.getAttribute("aria-label") === "Stripe-Testmodus · Keine Abbuchung");
    if (!dialog) { pending = null; return; }
    if (dialog.querySelector('[role="alert"], [role="status"]')) return;
    const frame = Array.from(dialog.querySelectorAll("iframe")).find(f => {
      try {
        const u = new URL(f.src);
        const box = f.getBoundingClientRect();
        return u.protocol === "https:" && (u.hostname === "stripe.com" || u.hostname.endsWith(".stripe.com")) &&
          box.width > 0 && box.height > 0;
      } catch { return false; }
    });
    if (frame) { const m = pending; pending = null; emit("GuideTestCheckoutOpened",m); }
  }
  const mutations = new MutationObserver(inspect);
  function sync() {
    const next = alive && hasMarketingConsent() && location.pathname === path;
    if (!next) {
      consent = false; stopPixel(); pending = null;
      intersection.disconnect(); observing = null; mutations.disconnect();
      if (!hasMarketingConsent()) clearMarketingData();
      return;
    }
    if (!consent) {
      consent = true; attribution = getAttribution(); cleanPixelLocation(path!);
      mutations.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["open","src","style","class"]});
      if (!view) { view = true; emit("ViewContent"); }
      inspect();
    }
  }
  const wrapped: typeof fetch = function(input, init) {
    let kind: ReturnType<typeof watchedRequest> = null;
    try { if (active()) kind = watchedRequest(path!,input,init); } catch {}
    const g = generation;
    const result = originalFetch.call(window,input,init);
    if (kind) void result.then(res => {
      if (!res.ok || !active() || g !== generation) return;
      const selected = kind;
      void res.clone().json().then(body => {
        if (!active() || g !== generation) return;
        if (selected === "lead" && body?.ok === true) emit("Lead");
        if (selected === "start") { pending = measurement(body?.measurement); inspect(); }
        if (selected === "status" && body?.paid === true) {
          const m = measurement(body.measurement); if (m) emit("GuideTestPaymentConfirmed",m);
        }
      }).catch(() => {});
    }).catch(() => {});
    return result;
  };
  window.fetch = wrapped;
  window.addEventListener(CONSENT_EVENT,sync);
  window.addEventListener("storage",sync);
  sync();
  return () => {
    alive = false; stopPixel(); pending = null;
    mutations.disconnect(); intersection.disconnect();
    window.removeEventListener(CONSENT_EVENT,sync); window.removeEventListener("storage",sync);
    if (window.fetch === wrapped) window.fetch = originalFetch;
  };
}
