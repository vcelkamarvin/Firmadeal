// Server-only. Receipts are issued by the two contact handlers after a successful write.
// Neither client-provided event names nor form fields are accepted by the relay.
import { createHmac, timingSafeEqual } from "node:crypto";

const origin = "https://www.firmadeal.de";
const endpoint = "https://graph.facebook.com/v25.0/353260370744957/events";
const idPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
type Env = Record<string,string|undefined>;
type Kind = "listings" | "kaufgesuche";
type Receipt = { id: string; time: number; proof: string };

function context(request: Request, env: Env) {
  const h = request.headers;
  const token = env.FD_META_CAPI_TOKEN;
  if (env.VERCEL_ENV !== "production" || !token || !/^[A-Za-z0-9._~-]{32,1024}$/.test(token) ||
      h.get("host") !== "www.firmadeal.de" || h.get("origin") !== origin ||
      h.get("sec-fetch-site") !== "same-origin" || h.get("x-fd-measurement") !== "lead-v2" ||
      h.get("content-type") !== "application/json") return;
  const ref = new URL(h.get("referer") || "");
  if (ref.origin !== origin || ref.search || ref.hash || ref.username || ref.password) return;
  const [,kind,resource,...extra] = ref.pathname.split("/");
  if ((kind !== "listings" && kind !== "kaufgesuche") || !idPattern.test(resource || "") || extra.length) return;
  const ua = h.get("user-agent");
  const fbp = h.get("cookie")?.match(/(?:^|;\s*)_fbp=(fb\.\d{1,2}\.\d{13}\.\d{1,24})(?:;|$)/)?.[1];
  if (!ua || ua.length>512 || !fbp) return;
  const key = createHmac("sha256",token).update("firmadeal/lead-receipt/v2").digest();
  const sign = (...parts: (string|number)[]) => createHmac("sha256",key).update(JSON.stringify(parts)).digest("hex");
  return {token,kind,resource,ua,fbp,sign,proof:(id:string,time:number)=>sign("proof",id,time,ref.pathname,fbp,ua)};
}

// null = existing conversation or stale retry. undefined = retain browser-only tracking.
export async function confirmedReceipt(request: Request, kind: Kind, resource: string, record: string,
  createdAt: () => Promise<string|undefined>, env: Env = process.env): Promise<Receipt|null|undefined> {
  try {
    const ctx = context(request,env);
    if (!ctx || ctx.kind !== kind || ctx.resource !== resource || !idPattern.test(record)) return;
    const created = await createdAt();
    if (!created) return;
    const time = Math.floor(Date.parse(created)/1000);
    const now = Math.floor(Date.now()/1000);
    if (!Number.isSafeInteger(time) || time < now-90 || time > now+5) return null;
    const id = ctx.sign("event",kind,record.toLowerCase());
    return {id,time,proof:ctx.proof(id,time)};
  } catch { return; }
}

export async function forwardLead(request: Request, env: Env = process.env, send: typeof fetch = fetch) {
  const reply = (status: number) => new Response(null,{status,headers:{"Cache-Control":"no-store"}});
  try {
    const ctx = context(request,env);
    if (!ctx || request.method !== "POST") return reply(403);
    const size = Number(request.headers.get("content-length"));
    if (!Number.isInteger(size) || size < 1 || size > 512) return reply(400);
    const raw = await request.text();
    if (raw.length > 512) return reply(400);
    const receipt = JSON.parse(raw);
    if (!receipt || typeof receipt !== "object" || Object.keys(receipt).length !== 3) return reply(400);
    const {id,time,proof} = receipt;
    const now = Math.floor(Date.now()/1000);
    if (typeof id !== "string" || !/^[a-f0-9]{64}$/.test(id) || typeof proof !== "string" ||
        !/^[a-f0-9]{64}$/.test(proof) || !Number.isSafeInteger(time) || time < now-120 || time > now+5 ||
        !timingSafeEqual(Buffer.from(proof),Buffer.from(ctx.proof(id,time)))) return reply(403);
    // Keep retries identical for Meta's event_name + event_id deduplication.
    const event = {event_name:"Lead",event_id:id,event_time:time,action_source:"website",
      event_source_url:origin+"/"+ctx.kind+"/"+ctx.resource,
      user_data:{client_user_agent:ctx.ua,fbp:ctx.fbp}};
    const response = await send(endpoint,{method:"POST",cache:"no-store",redirect:"error",
      headers:{"Content-Type":"application/json","Authorization":"Bearer "+ctx.token},
      body:JSON.stringify({data:[event]}),signal:AbortSignal.timeout(3500)});
    if (response.ok && (await response.json()).events_received === 1) return reply(204);
    return reply(502);
  } catch (error) { return reply(error instanceof SyntaxError ? 400 : 502); }
}
