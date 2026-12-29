import { createHmac } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import { parseLead } from "@/lib/book-funnel";
import { buyerMail, buyerPDF } from "@/lib/buyer-book";

const result = (status: number) =>
  Response.json(
    { ok: status === 200 },
    { status, headers: { "Cache-Control": "no-store" } },
  );
export async function POST(req: Request) {
  if (
    req.headers.get("origin") !== "https://www.firmadeal.de" ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return result(403);
  if (Number(req.headers.get("content-length")) > 2048) return result(413);
  const raw = await req.text();
  if (raw.length > 2048) return result(413);
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return result(400);
  }
  if (!data || (data.market !== "us" && data.market !== "de"))
    return result(400);
  const lead = parseLead(data);
  if (!lead) return result(400);
  const us = data.market === "us";
  const {
    SUPABASE_SERVICE_ROLE_KEY: key,
    NEXT_PUBLIC_SUPABASE_URL: url,
    RESEND_API_KEY: mail,
  } = process.env;
  const ip =
    req.headers.get("x-vercel-forwarded-for")?.split(",")[0] ||
    req.headers.get("x-real-ip");
  if (process.env.VERCEL_ENV !== "production" || !key || !url || !mail || !ip)
    return result(503);
  try {
    const db = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const limitKey = (val: string) =>
      createHmac("sha256", key)
        .update("book-limit:" + val)
        .digest("hex");
    const allowed = await db.rpc("fd_book_allow", {
      ip_key: limitKey(ip),
      email_key: limitKey(lead.email),
    });
    if (allowed.error || allowed.data !== true)
      return result(allowed.error ? 503 : 429);
    const pdf = await buyerPDF(us);
    const { data: row, error } = await db
      .from("fd_book_leads")
      .insert({
        ...lead,
        consent_version: us ? "us-buyer-48-v1" : "de-buyer-48-v1",
      })
      .select("id")
      .single();
    if (error || !row) return result(503);
    const sent = await new Resend(mail).emails.send({
      ...buyerMail(us, pdf),
      to: lead.email,
    });
    if (sent.error || !sent.data?.id) {
      await db.from("fd_book_leads").delete().eq("id", row.id);
      return result(502);
    }
    await db
      .from("fd_book_leads")
      .update({ sent_at: new Date().toISOString() })
      .eq("id", row.id);
    return result(200);
  } catch {
    return result(503);
  }
}
