import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

const edition = "fd-de-kompakt-2027-48";
const grossCents = 3800;
const domesticVatCents = 249;
const taxCode = "txcd_10302000";

const testHash =
  "801636a6601ffe3ccf42d43b584fc7631e348f3cc0566daea7c03614884f3278";
const digest = (v: string | Uint8Array) =>
  createHash("sha256").update(v).digest("hex");
const valid = (s: string) => /^[a-f0-9]{64}$/.test(s);
export const nonce = () => randomBytes(32).toString("hex");
export const cookieName = (id: string) => "__Host-fdbook-" + id;
const options = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex",
};
const reply = (status: number, msg = "") =>
  new Response(msg || null, { status, headers: options });
function authorize(req: Request, c: Config) {
  if (c.live) return true;
  const expected =
    "Basic " + Buffer.from("sandbox:" + c.password).toString("base64");
  return timingSafeEqual(
    Buffer.from(digest(req.headers.get("authorization") || ""), "hex"),
    Buffer.from(digest(expected), "hex"),
  );
}
const signIn = () =>
  new Response(null, {
    status: 401,
    headers: {
      ...options,
      "WWW-Authenticate": 'Basic realm="Firmadeal DE Sandbox"',
    },
  });
function orderToken(req: Request, order: string) {
  return (
    (req.headers.get("cookie") || "")
      .split(/;\s*/)
      .find((cookie) => cookie.startsWith(cookieName(order) + "="))
      ?.slice(cookieName(order).length + 1) || ""
  );
}
type Data = Record<string, string | number>;
export type BookIO = {
  stripe: Stripe;
  call: (action: string, payload: Data) => Promise<string>;
  file: () => Promise<Uint8Array>;
};
export function config(e: NodeJS.ProcessEnv = process.env) {
  const {
    EBOOK_DE_ORIGIN: origin = "",
    EBOOK_DE_SK: sk = "",
    EBOOK_DE_ENDPOINT: secret = "",
    EBOOK_DE_PRICE: price = "",
    EBOOK_DE_DB: url = "",
    EBOOK_DE_SERVICE: key = "",
    EBOOK_DE_ACCESS_PASSWORD: password = "",
    EBOOK_DE_PK: pk = "",
    EBOOK_DE_PDF_SHA256: pdfHash = "",
  } = e;
  const live = e.VERCEL_ENV === "production";
  if (live) {
    if (
      !["live", "live-drain"].includes(e.EBOOK_DE_MODE || "") ||
      e.EBOOK_DE_APPROVAL !== "fd-de-kompakt-2027-48:3800:DE7:verified" ||
      origin !== "https://www.firmadeal.de" ||
      !valid(pdfHash) ||
      pdfHash === testHash ||
      !/^pk_live_[A-Za-z0-9]+$/.test(pk) ||
      !/^[rs]k_live_[A-Za-z0-9]+$/.test(sk) ||
      !/^whsec_[A-Za-z0-9]+$/.test(secret) ||
      !/^price_[A-Za-z0-9]+$/.test(price) ||
      url !== "https://dgfradkmlelexoaayqfg.supabase.co" ||
      !key
    )
      return null;
    return {
      origin,
      sk,
      secret,
      price,
      url,
      key,
      password,
      pk,
      live,
      pdfHash,
      checkoutEnabled: e.EBOOK_DE_MODE === "live",
    };
  }
  if (
    !/^pk_test_[A-Za-z0-9]+$/.test(pk) ||
    (e.EBOOK_DE_MODE !== "sandbox" && e.EBOOK_DE_MODE !== "drain") ||
    !/^https:\/\/[a-z0-9.-]+(:\d+)?$/.test(origin) ||
    /\.?(firmadeal\.de|dealovr\.com)\.?(?::\d+)?$/.test(origin) ||
    !/^[rs]k_test_[A-Za-z0-9]+$/.test(sk) ||
    !/^whsec_[A-Za-z0-9]+$/.test(secret) ||
    !/^price_[A-Za-z0-9]+$/.test(price) ||
    !/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) ||
    url.includes("dgfradkmlelexoaayqfg") ||
    url === e.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "") ||
    !key ||
    key === e.SUPABASE_SERVICE_ROLE_KEY ||
    !/^[A-Za-z0-9._~-]{32,128}$/.test(password)
  )
    return null;
  return {
    origin,
    sk,
    secret,
    price,
    url,
    key,
    password,
    pk,
    live,
    pdfHash: testHash,
    checkoutEnabled: e.EBOOK_DE_MODE === "sandbox",
  };
}
type Config = NonNullable<ReturnType<typeof config>>;
export function services(c: Config): BookIO {
  // Deliberately separate from listing credentials and privateDatabase (disabled on preview).
  const stripe = new Stripe(c.sk, {
    apiVersion: "2025-02-24.acacia",
    timeout: 8000,
    maxNetworkRetries: 1,
  });
  const db = createClient(c.url, c.key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }),
    },
  });
  return {
    stripe,
    async call(action, payload) {
      const { data, error } = await db.rpc(
        c.live ? "fd_book_live" : "fd_book_test",
        { action, payload },
      );
      if (error || typeof data !== "string") throw Error("storage");
      return data;
    },
    async file() {
      const b = c.live ? "fd-ebook-de-private" : "fd-ebook-de-test";
      const bucket = await db.storage.getBucket(b);
      if (bucket.error || bucket.data.public !== false)
        throw Error("private bucket required");
      const { data, error } = await db.storage
        .from(b)
        .download(c.live ? edition + ".pdf" : "test-de.pdf");
      if (error || data.size > (c.live ? 50_000_000 : 4096))
        throw Error("fixture missing");
      return new Uint8Array(await data.arrayBuffer());
    },
  };
}
async function fixture(io: BookIO, c: Config) {
  const bytes = await io.file();
  if (
    digest(bytes) !== c.pdfHash ||
    Buffer.from(bytes.slice(0, 5)).toString() !== "%PDF-"
  )
    throw Error("wrong fixture");
  return bytes;
}
export async function offer(c: Config, io: BookIO) {
  const [price, settings, databaseVersion] = await Promise.all([
    io.stripe.prices.retrieve(c.price, { expand: ["product"] }),
    io.stripe.tax.settings.retrieve(),
    io.call("version", {}),
    fixture(io, c),
  ]);
  if (databaseVersion !== (c.live ? "fd-de-live.1" : "fd-de-test.3"))
    throw Error("sandbox test database mismatch");
  const product = price.product;
  if (
    price.id !== c.price ||
    price.livemode !== c.live ||
    !price.active ||
    price.type !== "one_time" ||
    price.currency !== "eur" ||
    price.tax_behavior !== "inclusive" ||
    price.unit_amount !== grossCents ||
    price.metadata.edition !== edition ||
    typeof product === "string" ||
    product.deleted ||
    product.livemode !== c.live ||
    !product.active ||
    product.tax_code !== taxCode
  )
    throw Error("sandbox price or product mismatch");
  if (
    settings.livemode !== c.live ||
    settings.status !== "active" ||
    settings.head_office?.address.country !== "DE"
  )
    throw Error("sandbox tax settings mismatch");
  const tax = await io.stripe.tax.calculations.create({
    currency: "eur",
    customer_details: {
      address: { country: "DE", postal_code: "10115" },
      address_source: "billing",
    },
    line_items: [
      {
        amount: grossCents,
        reference: edition,
        tax_code: taxCode,
        tax_behavior: "inclusive",
      },
    ],
  });
  const [vat] = tax.tax_breakdown;
  if (
    tax.livemode !== c.live ||
    tax.currency !== "eur" ||
    tax.amount_total !== grossCents ||
    tax.tax_amount_inclusive !== domesticVatCents ||
    tax.tax_amount_exclusive !== 0 ||
    tax.tax_breakdown.length !== 1 ||
    vat.taxability_reason !== "reduced_rated" ||
    vat.amount !== domesticVatCents ||
    !vat.inclusive ||
    vat.tax_rate_details.country !== "DE" ||
    vat.tax_rate_details.tax_type !== "vat" ||
    Number(vat.tax_rate_details.percentage_decimal) !== 7
  )
    throw Error("sandbox German VAT calculation mismatch");
  return grossCents;
}
export async function state(io: BookIO, id: string, token: string) {
  if (!valid(id) || !valid(token) || digest(token) !== id) return "missing";
  return io.call("read", { id });
}
async function checkout(req: Request, c: Config, io: BookIO) {
  const form = await req.formData();
  const token = String(form.get("nonce"));
  if (!valid(token) || [...form.keys()].join() !== "nonce")
    return reply(400, "Ungültige Anfrage.");
  const id = digest(token);
  const cents = await offer(c, io);
  const metadata = { edition, book_order: id };

  const session = await io.stripe.checkout.sessions.create(
    {
      mode: "payment",
      locale: "de",
      billing_address_collection: "required",
      adaptive_pricing: { enabled: false },
      automatic_tax: { enabled: true },
      line_items: [{ price: c.price, quantity: 1 }],
      metadata,
      payment_intent_data: { metadata },
      client_reference_id: id,
      ui_mode: "embedded",
      redirect_on_completion: "never",
      payment_method_types: ["card"],
      custom_text: {
        submit: {
          message: c.live
            ? "PDF-Download nach Zahlung. Nur für Kunden in Deutschland."
            : "Nur für den Test mit deutscher Rechnungsadresse. Sie erhalten ausschließlich eine Testdatei.",
        },
      },
    },
    { idempotencyKey: "fd-de-" + id },
  );
  if (
    session.livemode !== c.live ||
    session.status !== "open" ||
    !session.id.startsWith(c.live ? "cs_live_" : "cs_test_") ||
    session.currency !== "eur" ||
    session.amount_total !== cents ||
    session.automatic_tax?.enabled !== true ||
    !session.client_secret ||
    session.ui_mode !== "embedded"
  )
    throw Error("session");
  await io.call("open", { id, session: session.id, cents });
  return Response.json(
    { clientSecret: session.client_secret, id, pk: c.pk },
    {
      headers: {
        ...options,

        "Set-Cookie":
          cookieName(id) +
          "=" +
          token +
          "; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=176400",
      },
    },
  );
}
async function settledCharge(
  c: Config,
  io: BookIO,
  intent: string,
  order: string,
) {
  const payment = await io.stripe.paymentIntents.retrieve(intent, {
    expand: ["latest_charge"],
  });
  const charge = payment.latest_charge;
  if (
    payment.id !== intent ||
    payment.livemode !== c.live ||
    payment.status !== "succeeded" ||
    payment.metadata.edition !== edition ||
    payment.metadata.book_order !== order ||
    !charge ||
    typeof charge === "string" ||
    charge.livemode !== c.live ||
    !charge.paid ||
    !charge.captured
  )
    throw Error("sandbox payment mismatch");
  return charge;
}

function isReversed(charge: Stripe.Charge) {
  return charge.disputed || charge.refunded || charge.amount_refunded > 0;
}

async function refundIneligible(io: BookIO, intent: string, order: string) {
  try {
    const refund = await io.stripe.refunds.create(
      { payment_intent: intent, metadata: { edition, book_order: order } },
      { idempotencyKey: "fd-de-ineligible-" + intent },
    );
    if (refund.status !== "succeeded" && refund.status !== "pending")
      throw Error("sandbox refund requires review");
  } catch (error) {
    if (
      !(error instanceof Stripe.errors.StripeError) ||
      error.code !== "charge_already_refunded"
    )
      throw error;
  }
}
async function webhook(req: Request, c: Config, io: BookIO) {
  let event: Stripe.Event;
  try {
    event = io.stripe.webhooks.constructEvent(
      await req.text(),
      req.headers.get("stripe-signature") || "",
      c.secret,
    );
  } catch {
    return reply(400);
  }
  if (event.livemode !== c.live || !event.id) return reply(400);
  const type = event.type;
  let result: string;
  if (type === "payment_intent.payment_failed") {
    const pi = event.data.object;
    if (pi.metadata.edition !== edition) return reply(204);
    if (
      pi.livemode !== c.live ||
      !valid(pi.metadata.book_order) ||
      pi.currency !== "eur"
    )
      return reply(400);
    result = await io.call("decline", {
      id: pi.metadata.book_order,
      event: event.id,
      intent: pi.id,
    });
  } else if (type === "charge.refunded" || type === "charge.dispute.created") {
    const obj = event.data.object;
    const intent = obj.payment_intent;
    if (obj.livemode !== c.live) return reply(400);
    if (typeof intent !== "string") return reply(204);
    const pi = await io.stripe.paymentIntents.retrieve(intent);
    if (pi.metadata.edition !== edition) return reply(204);
    if (
      pi.livemode !== c.live ||
      pi.id !== intent ||
      !valid(pi.metadata.book_order)
    )
      return reply(400);
    result = await io.call("revoke", {
      id: pi.metadata.book_order,
      event: event.id,
      intent,
    });
  } else if (
    type === "checkout.session.completed" ||
    type === "checkout.session.async_payment_succeeded" ||
    type === "checkout.session.async_payment_failed" ||
    type === "checkout.session.expired"
  ) {
    const s = event.data.object;
    if (s.metadata?.edition !== edition) return reply(204);
    const id = s.metadata.book_order;
    if (
      !valid(id) ||
      s.client_reference_id !== id ||
      s.livemode !== c.live ||
      !s.id.startsWith(c.live ? "cs_live_" : "cs_test_") ||
      s.mode !== "payment" ||
      s.currency !== "eur"
    )
      return reply(400);
    const base = { event: event.id, id, session: s.id };
    if (
      type === "checkout.session.expired" ||
      type === "checkout.session.async_payment_failed"
    ) {
      result = await io.call("fail", base);
    } else {
      if (s.payment_status !== "paid") return reply(204);
      if (
        typeof s.payment_intent !== "string" ||
        s.status !== "complete" ||
        !s.amount_total
      )
        return reply(400);
      const charge = await settledCharge(c, io, s.payment_intent, id);
      if (
        charge.disputed ||
        charge.refunded ||
        s.customer_details?.address?.country !== "DE" ||
        s.automatic_tax?.enabled !== true ||
        s.automatic_tax.status !== "complete" ||
        s.total_details?.amount_tax !== domesticVatCents ||
        s.amount_total !== grossCents ||
        charge.currency !== "eur" ||
        charge.amount_captured !== grossCents
      ) {
        result = await io.call("revoke", { ...base, intent: s.payment_intent });
        if (
          !c.live &&
          result !== "missing" &&
          !charge.disputed &&
          !charge.refunded
        )
          await refundIneligible(io, s.payment_intent, id);
        if (c.live && !isReversed(charge)) return reply(503); // Manual review, no automated live refunds.
      } else if (isReversed(charge)) {
        result = await io.call("revoke", { ...base, intent: s.payment_intent });
      } else {
        result = await io.call("pay", {
          ...base,
          intent: s.payment_intent,
          cents: s.amount_total,
        });
      }
    }
  } else return reply(204);
  return reply(result === "missing" ? 503 : 204);
}
export async function handleBook(
  action: string,
  req: Request,
  c = config(),
  mock?: BookIO,
) {
  if (!c || new URL(req.url).origin !== c.origin)
    return reply(503, "Der Verkauf ist derzeit nicht verfügbar.");
  try {
    if (action === "webhook") return await webhook(req, c, mock ?? services(c));
    if (!authorize(req, c)) return signIn();
    if (req.headers.get("origin") !== c.origin) return reply(403);
    const io = mock ?? services(c);
    if (action === "checkout")
      return c.checkoutEnabled ? await checkout(req, c, io) : reply(503);
    if (action === "visit" || action === "sample") {
      if (await req.text()) return reply(400);
      await io.call(action, {});
      return reply(204);
    }
    if (action === "status") {
      const id = String((await req.formData()).get("id"));
      const status = await state(io, id, orderToken(req, id));
      return Response.json({ status }, { headers: options });
    }
    if (action === "download") {
      const id = String((await req.formData()).get("id"));
      if (!valid(id)) return reply(403);
      const unavailable = () =>
        reply(410, "Dieser Download ist nicht mehr verfügbar.");
      if ((await state(io, id, orderToken(req, id))) !== "paid")
        return unavailable();
      const bytes = await fixture(io, c);
      const intent = await io.call("intent", { id });
      if (
        !intent.startsWith("pi_") ||
        isReversed(await settledCharge(c, io, intent, id))
      )
        return unavailable();
      if ((await io.call("claim", { id })) !== "granted") return unavailable();
      return new Response(new Uint8Array(bytes), {
        headers: {
          ...options,
          "Content-Type": "application/pdf",
          "Content-Disposition": c.live
            ? 'attachment; filename="Firmadeal-Unternehmensverkauf.pdf"'
            : 'attachment; filename="Firmadeal-DE-TEST.pdf"',
        },
      });
    }
    return reply(404);
  } catch {
    return reply(
      503,
      "Der Dienst ist vorübergehend nicht verfügbar. Bitte versuchen Sie es später erneut.",
    );
  }
}
