import { mailbox, type Notice } from "./notifications.ts";
import type { Card } from "./publishing.ts";
import { NextRequest, NextResponse } from "next/server.js";
import { randomBytes, createHash } from "node:crypto";
import { get, put, del, BlobPreconditionFailedError } from "@vercel/blob";

type Message = {
  seller: boolean;
  text: string;
  time: number;
  offer?: number;
  email?: string;
};
type Room = {
  owner: string;
  sellerEmail?: string;
  visitors?: string[];
  firstOfferHours?: number;
  title: string;
  summary: string;
  price: number;
  expires: number;
  threads: Record<string, Message[]>;
};
const day = 86400000;
const cookie = "dealovr-inbox";
const token = () => randomBytes(32).toString("hex");
const valid = (s: unknown): s is string =>
  typeof s === "string" && /^[a-f0-9]{64}$/.test(s);
const clean = (s: unknown, limit: number) =>
  typeof s === "string" && s.length <= limit ? s.trim() : "";
const fail = (error: string, status = 400) =>
  NextResponse.json(
    { error },
    { status, headers: { "Cache-Control": "no-store" } },
  );
// Best-effort per-instance burst guard plus hard limits on every shared record.
const buckets = new Map<string, { until: number; hits: number }>();
function limited(key: string, limit: number) {
  const now = Date.now();
  if (buckets.size > 5000)
    for (const [k, v] of buckets) if (v.until <= now) buckets.delete(k);
  let bucket = buckets.get(key);
  if (!bucket || bucket.until < now) {
    if (buckets.size > 10000) return true;
    bucket = { until: now + 60000, hits: 0 };
    buckets.set(key, bucket);
  }
  return ++bucket.hits > limit;
}
const privateStore = { get, put, del };
export async function handleInquiries(
  req: NextRequest,
  storage = privateStore,
  resolveListing?: (
    id: string,
  ) => Promise<
    { card: Card; owner: boolean; sellerEmail?: string } | undefined
  >,
  notify?: (event: Notice) => void,
) {
  const { get, put, del } = storage;
  const origin = req.headers.get("origin");
  if (
    !origin ||
    new URL(req.url).protocol + "//" + req.headers.get("host") !== origin ||
    req.headers.get("content-type") !== "application/json"
  )
    return fail("Use the Dealovr website.", 403);
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || "local";
  if (limited(ip, 90)) return fail("Please try again in a minute.", 429);
  if (Number(req.headers.get("content-length")) > 12000)
    return fail("Too long.", 413);
  const body = await req.json().catch(() => null);
  if (!body || !["create", "view", "send", "revoke"].includes(body.action))
    return fail("Invalid request.");
  const session = req.cookies.get(cookie)?.value;
  const secret = valid(session) ? session : token();

  const create = body.action === "create";
  const id = create ? token() : body.id;
  if (!valid(id)) return fail("Invalid preview link.");
  const viewer = createHash("sha256").update(id).update(secret).digest("hex");
  const isPublic = body.market === true;
  if (isPublic && (create || body.action === "revoke"))
    return fail("Use your seller dashboard.", 403);
  const path = (isPublic ? "conversations/" : "previews/") + id + ".json";
  const gone = () =>
    fail("This preview expired or the owner stopped sharing it.", 404);
  // Re-read the room after conditional write conflicts. Never replay a
  // request after an ambiguous network error or a successful write.
  async function attempt(retries: number): Promise<NextResponse> {
    try {
      const listing = isPublic ? await resolveListing?.(id) : undefined;
      if (isPublic && !listing)
        return fail("This business is no longer listed.", 404);
      let notification: Notice | undefined;
      let room: Room;
      let etag: string | undefined;
      if (create) {
        if (limited("create:" + ip, 5))
          return fail("Please try again in a minute.", 429);
        const title = clean(body.title, 140),
          summary = clean(body.summary, 1000),
          price = body.price;
        if (
          !title ||
          !summary ||
          !Number.isSafeInteger(price) ||
          price < 1 ||
          price > 99999999999
        )
          return fail("Check the listing title, summary and asking price.");
        const sellerEmail = mailbox(body.sellerEmail);
        if (body.sellerEmail && !sellerEmail)
          return fail("Check the notification email.");
        room = {
          owner: viewer,
          ...(sellerEmail ? { sellerEmail } : {}),
          title,
          summary,
          price,
          expires: Date.now() + day * 7,
          visitors: [],
          threads: {},
        };
      } else {
        // Compressed reads can return weak ETags. Conditional writes need the
        // original storage ETag even for long conversations and large listings.
        const result = await get(path, {
          access: "private",
          useCache: false,
          headers: { "Accept-Encoding": "identity" },
        });
        if ((!result || result.statusCode !== 200) && listing) {
          const { title, price, summary } = listing.card;
          room = {
            title,
            price,
            summary,
            owner: "",
            threads: {},
            expires: Date.now() + 90 * day,
          };
        } else {
          if (!result || result.statusCode !== 200) return gone();
          room = await new Response(result.stream).json();
          if (room.expires <= Date.now()) {
            if (!listing) return gone();
            room = {
              ...room,
              threads: {},
              visitors: [],
              firstOfferHours: undefined,
            };
          }
          etag = result.blob.etag;
        }
        if (listing) {
          const { title, price, summary } = listing.card;
          Object.assign(room, {
            title,
            price,
            summary,
            expires: Date.now() + 90 * day,
          });
        }
      }
      const owner = listing ? listing.owner : viewer === room.owner;
      if (body.action === "revoke") {
        if (!owner) return fail("Only the owner can stop sharing.", 403);
        await del(path, { ifMatch: etag });
        return NextResponse.json({ closed: true });
      }
      // Distinct browsers per preview, excluding the owner. Never expose identifiers as audience metrics.
      const visitors = (room.visitors ??= []);
      const newVisit =
        !owner && !visitors.includes(viewer) && visitors.length < 10000;
      if (newVisit) visitors.push(viewer);
      if (body.action === "send") {
        if (!valid(session))
          return fail("Enable browser cookies and reopen this link.", 403);
        const text = clean(body.text, 1200);
        const target = owner ? body.thread : viewer;
        if (!text || !valid(target) || (owner && !room.threads[target]))
          return fail("Check your message and conversation.");
        const log = room.threads[target] || [];
        if (
          (!log.length && Object.keys(room.threads).length >= 30) ||
          log.length >= 60
        )
          return fail("This preview has reached its conversation limit.");
        const email = !owner ? mailbox(body.email) : "";
        if (!owner && listing && !email) return fail("Enter a reply email.");
        if (!owner && body.email && !email)
          return fail("Check the email address.");
        const offer = !owner ? body.offer : undefined;
        if (offer != null) {
          if (!Number.isSafeInteger(offer) || offer < 1 || offer > 99999999999)
            return fail("Check the offer amount.");
          room.firstOfferHours ??= Math.max(
            0,
            Math.floor(
              (Date.now() -
                (listing?.card.publishedAt ?? room.expires - 7 * day)) /
                3600000,
            ),
          );
        }
        log.push({
          text,
          seller: owner,
          time: Date.now(),
          ...(email ? { email } : {}),
          ...(offer ? { offer } : {}),
        });
        room.threads[target] = log;
        // A sender can never supply the destination of their own notification.
        // Honor an empty address on the buyer's latest preview message.
        const recipient = owner
          ? log
              .slice()
              .reverse()
              .find((m) => !m.seller)?.email
          : listing
            ? listing.sellerEmail
            : room.sellerEmail;
        const to = mailbox(recipient);
        if (to)
          notification = {
            kind: owner ? "reply" : offer ? "offer" : "message",
            to,
            title: room.title,
            text,
            price: room.price,
            ...(offer ? { offer } : {}),
            listing: isPublic ? id : undefined,
            conversation:
              !owner && isPublic
                ? Object.keys(room.threads).indexOf(target) + 1
                : undefined,
          };
      }
      if (create || body.action === "send" || newVisit) {
        await put(path, JSON.stringify(room), {
          access: "private",
          contentType: "application/json",
          addRandomSuffix: false,
          ttlDays: Math.max(1, Math.ceil((room.expires - Date.now()) / day)),
          ...(etag ? { ifMatch: etag } : {}),
        });
      }
      // Never enqueue until the conditional write succeeds. Mail failures
      // must not cause another attempt to append a committed message.
      if (notification && notify) {
        const recipient = createHash("sha256")
          .update(notification.to.toLowerCase())
          .digest("hex");
        if (!limited("notify:" + recipient, 15) && !limited("mail:" + ip, 30)) {
          try {
            notify(notification);
          } catch {
            console.error("Dealovr notification scheduling failed");
          }
        }
      }
      const response = NextResponse.json(
        {
          id,
          owner,
          emailEnabled:
            !!notify &&
            (!owner || !!(listing ? listing.sellerEmail : room.sellerEmail)),
          title: room.title,
          summary: room.summary,
          price: room.price,
          expires: room.expires,
          ...(owner
            ? { views: visitors.length, firstOfferHours: room.firstOfferHours }
            : {}),
          threads: owner ? room.threads : { mine: room.threads[viewer] || [] },
        },
        { headers: { "Cache-Control": "private, no-store" } },
      );
      response.cookies.set(cookie, secret, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/api/inquiries",
        maxAge: 30 * 86400,
      });
      return response;
    } catch (e) {
      if (
        e instanceof BlobPreconditionFailedError ||
        (isPublic && e instanceof Error && /already exists/i.test(e.message))
      ) {
        if (retries && !create) return attempt(retries - 1);
        return fail("Another message arrived. Refresh and retry.", 409);
      }
      console.error(
        "Dealovr preview storage error",
        e instanceof Error ? e.name : "unknown",
      );
      return fail("Preview storage is unavailable. Try again shortly.", 503);
    }
  }
  return attempt(2);
}
