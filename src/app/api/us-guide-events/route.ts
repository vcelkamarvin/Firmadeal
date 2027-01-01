import { createClient } from "@supabase/supabase-js";
import { parseUSGuideEvent } from "@/lib/us-guide-events";
export const dynamic = "force-dynamic";
const reply = (status: number) => new Response(null, {status, headers: {"Cache-Control": "no-store"}});
export async function POST(req: Request) {
  if (req.headers.get("origin") !== "https://www.firmadeal.de" || !req.headers.get("content-type")?.startsWith("application/json")) return reply(403);
  if (Number(req.headers.get("content-length")) > 200) return reply(413);
  const raw = await req.text();
  if (raw.length > 200) return reply(413);
  let value: unknown;
  try { value = JSON.parse(raw); } catch { return reply(400); }
  const event = parseUSGuideEvent(value);
  if (!event) return reply(400);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (process.env.VERCEL_ENV !== "production" || !url || !key) return reply(503);
  try {
    const db = createClient(url, key, {auth: {persistSession: false, autoRefreshToken: false}});
    const { error } = await db.rpc("fd_us_guide_event", { v: event.variant, e: event.event });
    return reply(error ? 503 : 204);
  } catch { return reply(503); }
}
