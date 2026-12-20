export const dynamic = "force-dynamic";

import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { privateDatabase } from "@/lib/firmadeal-db";
import { boundedText, optionalInt, uuid } from "@/lib/firmadeal-input";

export async function POST(request: Request) {
  const input = await request.json().catch(() => null);
  const email = boundedText(input?.email, 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "invalid_email" }, { status: 400 });
  }

  const min = optionalInt(input.budgetMin, 1_000_000_000);
  const max = optionalInt(input.budgetMax, 1_000_000_000);
  if (min !== null && max !== null && min > max) {
    return NextResponse.json({ error: "invalid_budget" }, { status: 400 });
  }

  const values = (value: unknown) => Array.isArray(value)
    ? value.slice(0, 25).map((item) => boundedText(item, 100)).filter(Boolean)
    : [];
  const db = privateDatabase();
  if (!db) return NextResponse.json({ error: "storage_unavailable" }, { status: 503 });

  const { error } = await db.rpc("firmadeal_submit_lead", {
    p_request: typeof input.requestId === "string" && uuid.test(input.requestId) ? input.requestId : randomUUID(),
    p_email: email,
    p_name: boundedText(input.name, 120),
    p_role: boundedText(input.buyerType, 100),
    p_sectors: values(input.branchen),
    p_regions: values(input.regionen),
    p_min: min,
    p_max: max,
    p_note: boundedText(input.note, 2000),
  });
  if (error) {
    console.error("[buyer-lead] storage failed", error.code);
    return NextResponse.json({ error: "storage_unavailable" }, { status: 503 });
  }
  return NextResponse.json({ ok: true, stored: true });
}
