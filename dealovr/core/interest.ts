import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server.js";
import { inventory } from "./data.ts";
import { mailbox, mailSettings, sendNotice } from "./notifications.ts";

const requests = new Map<string, { count: number; until: number }>();
function limited(key: string) {
  const now = Date.now();
  if (requests.size > 2000)
    for (const [id, entry] of requests)
      if (entry.until < now) requests.delete(id);
  let current = requests.get(key);
  if (!current || current.until < now) {
    if (requests.size > 5000) return true;
    current = { count: 0, until: now + 60000 };
    requests.set(key, current);
  }
  return ++current.count > 6;
}
const fail = (error: string, status = 400) =>
  NextResponse.json({ error }, { status });
export async function handleInterest(
  req: NextRequest,
  deliver = sendNotice,
  settings = mailSettings(),
  inbox = process.env.DEALOVR_TEAM_EMAIL,
) {
  const origin = req.nextUrl.protocol + "//" + req.headers.get("host");
  if (
    req.method !== "POST" ||
    req.headers.get("origin") !== origin ||
    req.headers.get("content-type") !== "application/json"
  )
    return fail("Use the form on Dealovr.", 403);
  if (Number(req.headers.get("content-length")) > 12000)
    return fail("Shorten your message.", 413);
  const input = await req.json().catch(() => null);
  const business = inventory.find((item) => item.id === input?.id);
  if (
    !business ||
    input.website ||
    input.consent !== true ||
    typeof input.requestId !== "string" ||
    !/^[0-9a-f-]{36}$/.test(input.requestId)
  )
    return fail("Check the listing and try again.");
  const email = mailbox(input.email);
  const amount = input.amount;
  const message = typeof input.message === "string" ? input.message.trim() : "";
  const terms = typeof input.terms === "string" ? input.terms.trim() : "";
  if (!email) return fail("Enter a valid email address.");
  if (!message || message.length > 1500 || terms.length > 500)
    return fail("Check your message and budget details.");
  if (
    amount != null &&
    (!Number.isSafeInteger(amount) || amount < 1 || amount > 99999999999)
  )
    return fail("Check your budget.");
  const to = mailbox(inbox);
  if (!settings || !to)
    return fail(
      "The team inbox is temporarily unavailable. Try again later.",
      503,
    );
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || "local";
  if (limited(ip))
    return fail("Please wait a minute before sending again.", 429);
  // Never accept a destination, title, price or listing URL from the form.
  const text = [
    message,
    amount && terms ? "Terms · " + terms : "",
    input.docs === true
      ? "Interested in financial records for similar businesses."
      : "",
  ]
    .filter(Boolean)
    .join(" ");
  const requestId = createHash("sha256")
    .update(JSON.stringify([input.requestId, business.id, email, amount, text]))
    .digest("hex");
  const delivered = await deliver(
    {
      kind: "interest",
      to,
      replyTo: email,
      title: business.title + " · " + business.place,
      price: business.price,
      offer: amount ?? undefined,
      text,
      requestId,
    },
    settings,
  ).catch(() => false);
  if (!delivered)
    return fail(
      "Couldn’t send your inquiry. Your message is still here. Try again.",
      503,
    );
  return NextResponse.json(
    { sent: true },
    { headers: { "Cache-Control": "no-store" } },
  );
}
