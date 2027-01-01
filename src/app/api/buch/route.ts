import { readFile } from "node:fs/promises";
import { openUS, usMailForResend } from "@/lib/us48";
import { openEdition } from "@/lib/de48";
import { createHmac } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import { bookMail, parseLead, digest } from "@/lib/book-funnel";

const response = (status: number) =>
  Response.json(
    { ok: status === 200 },
    { status, headers: { "Cache-Control": "no-store" } },
  );
export async function POST(req: Request) {
  if (
    req.headers.get("origin") !== "https://www.firmadeal.de" ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return response(403);
  if (Number(req.headers.get("content-length")) > 2048) return response(413);
  const data = await req.json().catch(() => null);
  if (!data || typeof data !== "object") return response(400);
  const us = data.market === "us";
  if (us && data.action !== "request") return response(400);
  const v = data.variant;
  const confirm = data.action === "confirm";
  const view = data.action === "view";
  const lead = parseLead(data);
  if (
    confirm
      ? typeof data.token !== "string" || !/^\w{64}$/.test(data.token)
      : view
        ? v !== "paid" && v !== "free"
        : !lead
  )
    return response(400);
  const {
    SUPABASE_SERVICE_ROLE_KEY: key,
    NEXT_PUBLIC_SUPABASE_URL: url,
    RESEND_API_KEY: mail,
  } = process.env;
  if (process.env.VERCEL_ENV !== "production" || !key || !url || !mail)
    return response(503);
  try {
    const db = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    if (view) {
      const { error } = await db.rpc("fd_book_visit", { v });
      return response(error ? 503 : 200);
    }
    if (confirm) {
      const { data: found, error } = await db
        .from("fd_book_leads")
        .update({ confirmed_at: new Date().toISOString(), token_hash: null })
        .eq("variant", "paid")
        .eq("token_hash", digest(data.token))
        .gt("created_at", new Date(Date.now() - 48 * 3600000).toISOString())
        .select("id");
      return response(error ? 503 : found?.length ? 200 : 410);
    }
    if (!lead) return response(400);
    const ip =
      req.headers.get("x-vercel-forwarded-for")?.split(",")[0] ||
      req.headers.get("x-real-ip");
    if (!ip) return response(503);
    const hash = (s: string) =>
      createHmac("sha256", key)
        .update("book-limit:" + s)
        .digest("hex");
    const { data: allowed, error: err } = await db.rpc("fd_book_allow", {
      ip_key: hash(ip),
      email_key: hash(lead.email),
    });
    if (err || !allowed) return response(err ? 503 : 429);
    const message = us
      ? usMailForResend(
          openUS(
            await readFile(process.cwd() + "/src/lib/us48.bin"),
            process.env.FD_GUIDE_DE48_V1,
          ),
        )
      : bookMail(
          openEdition(
            await readFile(process.cwd() + "/src/lib/de48.bin"),
            process.env.FD_GUIDE_DE48_V1,
          ),
        );
    const { data: row, error } = await db
      .from("fd_book_leads")
      .insert({
        ...lead,
        consent_version: us ? "us-guide-48-v1" : "de-guide-48-v1",
      })
      .select("id")
      .single();
    if (error || !row) return response(503);
    const result = await new Resend(mail).emails.send({
      ...message,
      to: lead.email,
    });
    if (result.error || !result.data?.id) {
      await db.from("fd_book_leads").delete().eq("id", row.id);
      return response(502);
    }
    await db
      .from("fd_book_leads")
      .update({ sent_at: new Date().toISOString() })
      .eq("id", row.id);
    return response(200);
  } catch {
    return response(503);
  }
}
