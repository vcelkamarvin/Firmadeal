// No account ID, draft ID, valuation, page URL or form values leave the browser.
// Independent random receipt per event, only after analytics consent.
export type FunnelEvent = "started" | "completed";
type Receipt = {token:string; created:number; sent:boolean};
const prefix = "firmadeal:seller-funnel:v1:";
const ttl = 7 * 86400000;
const inflight = new Set<string>();

function allowed() {return localStorage.getItem("cookie_consent") === "all";}
function receiptKey(draftKey:string,event:FunnelEvent) {return prefix+draftKey+":"+event;}
function read(key:string):Receipt|null {
  try {
    const raw=localStorage.getItem(key);
    if (!raw) return null;
    const value=JSON.parse(raw) as Receipt;
    if (Date.now()-value.created>ttl) {localStorage.removeItem(key);return null;}
    return value;
  } catch {return null;}
}

async function send(key:string) {
  if (!allowed() || inflight.has(key)) return;
  const item=read(key);
  if (!item || item.sent) return;
  inflight.add(key);
  try {
    const event=key.endsWith(":completed") ? "completed" : "started";
    const response=await fetch("/api/seller-funnel",{
      method:"POST",credentials:"omit",referrerPolicy:"no-referrer",keepalive:true,
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({event,token:item.token,consent:true}),
      signal:AbortSignal.timeout(2500),
    });
    if (response.ok && allowed() && read(key)?.token === item.token)
      localStorage.setItem(key,JSON.stringify({...item,sent:true}));
  } catch {/* Outbox remains for later retry; analytics cannot block the seller. */}
  finally {inflight.delete(key);}
}

function ownKeys() {
  return Array.from({length:localStorage.length},(_,i)=>localStorage.key(i))
    .filter((key):key is string=>Boolean(key?.startsWith(prefix)));
}
export async function flushSellerFunnel() {
  try {
    if (!allowed()) {for (const key of ownKeys()) localStorage.removeItem(key);return;}
    await Promise.all(ownKeys().map(key=>send(key)));
  } catch {/* Storage denied. No tracking. */}
}

export async function recordSellerFunnel(draftKey:string,event:FunnelEvent) {
  try {
    if (!draftKey || !allowed()) return;
    const key=receiptKey(draftKey,event);
    const queue=()=>{
      if (!allowed()) return;
      // Only count completions belonging to a consented, measured start.
      if (event==="completed" && !read(receiptKey(draftKey,"started"))) return;
      if (!read(key)) localStorage.setItem(key,JSON.stringify({token:crypto.randomUUID(),created:Date.now(),sent:false}));
    };
    if (navigator.locks) await navigator.locks.request(key,queue);
    else queue();
    await send(key);
  } catch {/* Cannot measure safely; still allow the draft. */}
}
