// Public browser ID. No access tokens or form data belong in this module.
const pixelId = "353260370744957";
const site = "https://www.firmadeal.de";
export const consentKey = "firmadeal:meta-pixel:v2";
const pages = new Set(["/", "/listings", "/kaufgesuche", "/kaeufer", "/unternehmen-verkaufen",
  "/unternehmenswert", "/unternehmenswert/szenario", "/nachfolge-atlas", "/nachfolge-ratgeber",
  "/berater", "/pricing", "/blog", "/sell"]);
const detail = /^\/(listings|kaufgesuche)\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

type Pixel = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push: Pixel;
  loaded: boolean;
  version: string;
  disablePushState: boolean;
};
type PixelWindow = Window & {fbq?: Pixel; _fbq?: Pixel};
let owned: Pixel | undefined;
let initialized = false;
let active = false;
let blocked = false;
let lastPage = "";
let generation = 0;
const seenLeads = new Set<string>();

export function choice() {
  try {
    const value = localStorage.getItem(consentKey);
    if (value === "yes" || value === "no") return value;
    // Keep an earlier refusal. A prior browser-only grant does not cover CAPI.
    return localStorage.getItem("firmadeal:meta-pixel:v1") === "no" ? "no" : null;
  } catch { return null; }
}

function publicAddress(url: URL) {
  // The SDK reads location itself. Do not initialize on forms with draft tokens,
  // private pages, arbitrary filters, free text, fragments or other domains.
  if (url.origin !== site || url.hash || url.username || url.password) return false;
  const path = url.pathname;
  if (!pages.has(path) && !detail.test(path) && !/^\/(blog|nachfolge-ratgeber)\/[a-z0-9-]+$/.test(path)) return false;
  let safe = true;
  url.searchParams.forEach((value,key) => {
    if (!/^(fbclid|utm_source|utm_medium|utm_campaign|utm_id|utm_content)$/.test(key) ||
        !/^[a-zA-Z0-9_-]{1,250}$/.test(value)) safe = false;
  });
  return safe;
}

function currentPage() {
  try {
    if (blocked || choice() !== "yes") return "";
    const url = new URL(window.location.href);
    if (!publicAddress(url)) return "";
    if (document.referrer) {
      const ref = new URL(document.referrer);
      if (ref.search || ref.hash || (ref.origin === site ? !publicAddress(ref) : ref.pathname !== "/")) return "";
    }
    return url.href;
  } catch { return ""; }
}

function pause() {
  generation++;
  lastPage = "";
  if (active) {
    active = false;
    try { owned?.("consent","revoke"); } catch { /* No more tracking calls. */ }
  }
}

export function revokePixel() {
  blocked = true;
  pause();
  seenLeads.clear();
  for (const name of ["_fbp","_fbc"]) {
    for (const domain of ["","; Domain=firmadeal.de"]) {
      try { document.cookie = name + "=; Max-Age=0; Path=/" + domain; } catch { /* Cookies unavailable. */ }
    }
  }
}

function send(name: "PageView" | "Lead", eventID: string = crypto.randomUUID()) {
  if (!active || !owned || currentPage() !== lastPage || !lastPage) return;
  owned("trackSingle", pixelId, name, {}, { eventID });
}

function update() {
  const page = currentPage();
  if (!page) { pause(); return; }
  if (!owned?.callMethod || page === lastPage) return;
  if (!initialized) {
    owned("set","autoConfig",false,pixelId);
    owned("init",pixelId);
    initialized = true;
  }
  if (!active) {
    owned("consent","grant");
    active = true;
  }
  lastPage = page;
  send("PageView");
}

export function syncPixel(newChoice = false) {
  try {
    if (newChoice) blocked = choice() !== "yes";
    if (!currentPage() || owned) { update(); return; }
    const w = window as PixelWindow;
    if (w.fbq || w._fbq) return;
    const fn = ((...args: unknown[]) => {
      if (fn.callMethod) fn.callMethod.apply(fn,args);
      else fn.queue.push(args);
    }) as Pixel;
    fn.queue = [];
    fn.push = fn;
    fn.loaded = true;
    fn.version = "2.0";
    fn.disablePushState = true;
    w.fbq = w._fbq = owned = fn;
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://connect.facebook.net/en_US/fbevents.js";
    script.referrerPolicy = "no-referrer";
    // Never queue a visit before consent has been checked again at SDK readiness.
    script.onload = () => { try { update(); } catch { pause(); } };
    script.onerror = () => {
      if (w.fbq === fn) delete w.fbq;
      if (w._fbq === fn) delete w._fbq;
      owned = undefined;
      script.remove();
    };
    document.head.appendChild(script);
  } catch { pause(); }
}

type Receipt = { id:string; time:number; proof:string };
export function inquiryHeaders(): Record<string,string> {
  const headers: Record<string,string> = {"Content-Type":"application/json"};
  const page = currentPage();
  if (active && page && page === lastPage && detail.test(new URL(page).pathname)) {
    headers["X-FD-Measurement"] = "lead-v2";
  }
  return headers;
}

// A response is eligible only in the same consent window and on the same detail page.
// The idempotency key is local only, never sent to Meta.
export function beginInquiry() {
  const page = currentPage();
  const ticket = generation;
  return (key: string, receipt?: Receipt|null) => {
    try {
      if (!key || !page || !active || ticket !== generation || page !== currentPage() ||
          page !== lastPage || !detail.test(new URL(page).pathname) || seenLeads.has(key)) return;
      if (receipt === null) return;
      seenLeads.add(key);
      if (!receipt || !/^[a-f0-9]{64}$/.test(receipt.id)) { send("Lead"); return; }
      send("Lead",receipt.id);
      if (ticket !== generation || page !== currentPage()) return;
      void fetch("/api/measurement/lead",{
        method:"POST", headers:inquiryHeaders(), credentials:"same-origin", mode:"same-origin",
        keepalive:true, redirect:"error", body:JSON.stringify({id:receipt.id,time:receipt.time,proof:receipt.proof}),
      }).catch(()=>{ /* The inquiry already succeeded. */ });
    } catch { /* Tracking must never disrupt contact or navigation. */ }
  };
}
