import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";
export const maxDuration = 30;
const berlin = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" });

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret?.trim() || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.json({ error: "missing_database" }, { status: 503 });
  try {
    const db = createClient(url, key, { auth: { persistSession: false } });
    const now = new Date();
    const day = berlin.format(now);
    // A Berlin day always fits in this UTC window, including the 25-hour day.
    const { data, error, count } = await db
      .from("blog_posts")
      .select("published_at", { count: "exact" })
      .eq("published", true)
      .gte("published_at", new Date(Date.parse(day) - 86400000).toISOString())
      .lt("published_at", new Date(Date.parse(day) + 86400000).toISOString());
    if (error || !data || count !== data.length) throw new Error();
    if (data.some((row) => berlin.format(new Date(row.published_at)) === day)) {
      return NextResponse.json({ action: "skipped", reason: "already_published_today" });
    }
  } catch {
    return NextResponse.json({ error: "database_unknown" }, { status: 503 });
  }
  const token = process.env.GITHUB_DISPATCH_TOKEN;
  if (!token) return NextResponse.json({ error: "missing_github_token" }, { status: 503 });
  try {
    const response = await fetch(
      "https://api.github.com/repos/vcelkamarvin/Firmadeal/actions/workflows/seo-content.yml/dispatches",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github+json",
          "Content-Type": "application/json",
          "User-Agent": "firmadeal-blog-watchdog",
        },
        signal: AbortSignal.timeout(10000),
        body: JSON.stringify({ ref: "main", inputs: { count: "1", force: "false" } }),
      },
    );
    if (response.ok) return NextResponse.json({ action: "dispatched" });
  } catch {
    /* Do not expose GitHub response details. */
  }
  return NextResponse.json({ error: "dispatch_failed" }, { status: 502 });
}
