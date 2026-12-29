import { mailbox } from "./notifications.ts";
import { CompactEncrypt, compactDecrypt } from "jose";
import {
  eligible,
  visible,
  prepare,
  InvalidPublication,
  type Publication,
  type Directory,
} from "./publishing.ts";
import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server.js";
import Stripe from "stripe";
import { get, put, BlobPreconditionFailedError } from "@vercel/blob";

const prices = {
  Monthly: { cents: 7900, interval: "month" },
  Annual: { cents: 39900, interval: "year" },
  "Premium Annual": { cents: 79900, interval: "year" },
} as const;

type Plan = keyof typeof prices;
type Mode = "test" | "live";
export type State = {
  backup?: string;
  sellerEmail?: string;
  publication?: Publication;
  periodEnd?: number;
  plan?: Plan;
  listing?: { title: string; summary: string; price: number };
  session: string;
  status: string;
  subscription?: string;
  hold?: boolean;
  paidConfirmed?: boolean;
};
type RecordVersion = { data: State; etag: string };
type Store = {
  read(key: string): Promise<RecordVersion | null>;
  write(key: string, value: State, etag?: string): Promise<string>;
};
export type Config = {
  directory?: Directory;
  stripe: Stripe;
  mode: Mode;
  webhook?: string;
  store: Store;
  portalConfiguration?: string;
  priceIds?: Record<Plan, string>;
};

const store: Store = {
  async read(key) {
    // Compressed reads can return weak ETags. Conditional writes need the
    // original storage ETag even for long conversations and large listings.
    const blob = await get(key, {
      access: "private",
      useCache: false,
      headers: { "Accept-Encoding": "identity" },
    });
    if (!blob || blob.statusCode !== 200) return null;
    return {
      data: await new Response(blob.stream).json(),
      etag: blob.blob.etag,
    };
  },
  async write(key, data, etag) {
    const saved = await put(key, JSON.stringify(data), {
      access: "private",
      addRandomSuffix: false,
      contentType: "application/json",
      ...(etag ? { ifMatch: etag } : {}),
    });
    return saved.etag;
  },
};

// Keep sandbox and live bindings separate from each other and from Firmadeal.
export function configuration(): Config | null {
  const key = process.env.DEALOVR_STRIPE_SECRET_KEY?.trim();
  const webhook = process.env.DEALOVR_STRIPE_WEBHOOK_SECRET?.trim();
  if (
    !key ||
    !/^[sr]k_(test|live)_[a-zA-Z0-9]+$/.test(key) ||
    !process.env.BLOB_READ_WRITE_TOKEN
  )
    return null;
  const mode = key.includes("_live_") ? "live" : "test";
  if (mode === "test" && process.env.VERCEL_ENV === "production") return null;
  if (
    mode === "live" &&
    (process.env.DEALOVR_STRIPE_LIVE !== "true" ||
      !webhook?.startsWith("whsec_") ||
      process.env.VERCEL_ENV !== "production")
  )
    return null;
  const priceIds: Record<Plan, string> = {
    Monthly:
      process.env.DEALOVR_STRIPE_PRICE_MONTHLY?.trim() ||
      (mode === "live" ? "price_1UrxRg0yoeotmkPhDYEh2bMh" : ""),
    Annual:
      process.env.DEALOVR_STRIPE_PRICE_ANNUAL?.trim() ||
      (mode === "live" ? "price_1UrxRn0yoeotmkPhTZJhEyeP" : ""),
    "Premium Annual":
      process.env.DEALOVR_STRIPE_PRICE_PREMIUM?.trim() ||
      (mode === "live" ? "price_1UrxRm0yoeotmkPhWu4kGNbV" : ""),
  };
  const ids = Object.values(priceIds);
  const usePrices = mode === "live" || ids.some(Boolean);
  if (
    usePrices &&
    (new Set(ids).size !== 3 ||
      !ids.every((id) => /^price_[A-Za-z0-9]+$/.test(id)))
  )
    return null;
  return {
    priceIds: usePrices ? priceIds : undefined,
    stripe: new Stripe(key, { maxNetworkRetries: 2, timeout: 10000 }),
    mode,
    webhook,
    store,
    portalConfiguration:
      process.env.DEALOVR_STRIPE_PORTAL_CONFIGURATION?.trim() ||
      (mode === "live" ? "bpc_1UrxTP0yoeotmkPhnMD6CFWG" : undefined),
  };
}

const valid = (value: unknown): value is string =>
  typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
const planName = (value: unknown): value is Plan =>
  typeof value === "string" && Object.hasOwn(prices, value);
const objectId = (value: string | { id: string } | null | undefined) =>
  typeof value === "string" ? value : value?.id;
const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");
const keyOf = (mode: Mode, owner: string) =>
  "billing/" + mode + "/" + owner + ".json";
const json = (body: object, status = 200) =>
  NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const fail = (error: string, status = 400) => json({ error }, status);
const none = { status: "none", active: false, portal: false };

function sessionPlan(
  session: Stripe.Checkout.Session,
  owner: string,
  mode: Mode,
) {
  const plan = session.metadata?.plan;
  if (
    !planName(plan) ||
    session.mode !== "subscription" ||
    session.livemode !== (mode === "live") ||
    session.metadata?.market !== "dealovr-us" ||
    session.metadata?.owner !== owner ||
    session.client_reference_id !== owner
  )
    throw Error("Session mismatch");
  return plan;
}

function matchesPrice(price: Stripe.Price, plan: Plan, config: Config) {
  const expected = prices[plan];
  const id = config.priceIds?.[plan];
  return (
    (!id || id === price.id) &&
    price.livemode === (config.mode === "live") &&
    price.currency === "usd" &&
    price.unit_amount === expected.cents &&
    price.recurring?.interval === expected.interval &&
    price.recurring.interval_count === 1
  );
}

async function lineItem(
  config: Config,
  plan: Plan,
): Promise<Stripe.Checkout.SessionCreateParams.LineItem> {
  const id = config.priceIds?.[plan];
  if (id) {
    const price = await config.stripe.prices.retrieve(id, {
      expand: ["product"],
    });
    const product = price.product;
    if (
      !price.active ||
      !matchesPrice(price, plan, config) ||
      price.metadata.market !== "dealovr-us" ||
      (config.mode === "live" && price.tax_behavior !== "exclusive") ||
      typeof product === "string" ||
      product.deleted ||
      !product.active ||
      product.metadata.market !== "dealovr-us"
    )
      throw Error("Price mismatch");
    return { quantity: 1, price: id };
  }
  if (config.mode !== "test") throw Error("Missing price");
  const price = prices[plan];
  return {
    quantity: 1,
    price_data: {
      currency: "usd",
      unit_amount: price.cents,
      recurring: { interval: price.interval },
      tax_behavior: "exclusive",
      product_data: {
        name: "Dealovr listing · " + plan,
        metadata: { market: "dealovr-us" },
      },
    },
  };
}

// Stripe remains authoritative. Never grant a plan from URL parameters, browser
// state, or an old event. Even delayed deliveries reconcile the current subscription.
// A status poll can race another tab or a signed payment event. Only repeat
// this read/reconcile operation, never a checkout or publication request.
async function reconcile(
  config: Config,
  owner: string,
  initial: RecordVersion,
  proof?: Parameters<typeof reconcileOnce>[3],
) {
  let record = initial;
  for (let retry = 0; ; retry++) {
    try {
      return await reconcileOnce(config, owner, record, proof);
    } catch (e) {
      if (!(e instanceof BlobPreconditionFailedError) || retry >= 2) throw e;
      const fresh = await config.store.read(keyOf(config.mode, owner));
      if (!fresh || fresh.data.session !== initial.data.session) throw e;
      record = fresh;
    }
  }
}
async function reconcileOnce(
  config: Config,
  owner: string,
  record: RecordVersion,
  proof?: {
    heldSubscription?: string;
    paidSession?: string;
    paidSubscription?: string;
  },
) {
  const { stripe, mode } = config;
  const session = await stripe.checkout.sessions.retrieve(record.data.session, {
    expand: ["subscription"],
  });
  const plan = sessionPlan(session, owner, mode);
  const subscription =
    session.subscription && typeof session.subscription !== "string"
      ? session.subscription
      : null;
  const customer = objectId(session.customer);
  const hold =
    !!record.data.hold ||
    !!(proof?.heldSubscription && proof.heldSubscription === subscription?.id);
  // A browser refresh can observe a completed checkout before Stripe delivers
  // its webhook. Live access requires a signed payment event for this purchase.
  const paidConfirmed =
    !!record.data.paidConfirmed ||
    proof?.paidSession === session.id ||
    !!(proof?.paidSubscription && proof.paidSubscription === subscription?.id);
  let status =
    session.status === "expired"
      ? "canceled"
      : session.status === "open"
        ? "open"
        : "processing";
  if (subscription) {
    const item = subscription.items.data[0];
    if (
      !customer ||
      objectId(subscription.customer) !== customer ||
      subscription.metadata.market !== "dealovr-us" ||
      subscription.metadata.owner !== owner ||
      subscription.metadata.plan !== plan ||
      subscription.livemode !== (mode === "live") ||
      subscription.items.data.length !== 1 ||
      !item ||
      !matchesPrice(item.price, plan, config) ||
      item.quantity !== 1 ||
      (config.priceIds?.[plan] && item.price.metadata.market !== "dealovr-us")
    )
      throw Error("Subscription mismatch");
    if (
      subscription.status === "canceled" ||
      subscription.status === "incomplete_expired"
    )
      status = "canceled";
    else if (hold || subscription.pause_collection) status = "paused";
    else if (subscription.status === "active")
      status =
        session.status === "complete" &&
        session.payment_status === "paid" &&
        (mode === "test" || paidConfirmed)
          ? "active"
          : "processing";
    else if (["past_due", "unpaid", "paused"].includes(subscription.status))
      status = subscription.status;
  }
  const periodEnd =
    subscription?.current_period_end ??
    (subscription?.items.data[0] as { current_period_end?: number } | undefined)
      ?.current_period_end;
  // Take the notification address only from the validated Stripe purchase.
  const sellerEmail =
    status === "active"
      ? mailbox(session.customer_details?.email) ||
        mailbox(session.customer_email) ||
        record.data.sellerEmail
      : record.data.sellerEmail;
  const state: State = {
    ...record.data,
    sellerEmail,
    session: session.id,
    plan,
    periodEnd,
    subscription: subscription?.id,
    status,
    hold,
    paidConfirmed,
  };
  let etag = record.etag;
  if (
    record.data.sellerEmail !== sellerEmail ||
    record.data.status !== status ||
    record.data.periodEnd !== periodEnd ||
    record.data.plan !== plan ||
    record.data.subscription !== subscription?.id ||
    !!record.data.hold !== hold ||
    !!record.data.paidConfirmed !== paidConfirmed
  ) {
    etag = await config.store.write(keyOf(mode, owner), state, record.etag);
  }
  return {
    session,
    customer,
    etag,
    state,
    publicStatus: {
      mode,
      status,
      plan,
      active: status === "active",
      portal: !!(customer && subscription),
      periodEnd,
      canPublish: eligible(state, mode),
      publication: state.publication
        ? {
            id: state.publication.content.id,
            title: state.publication.content.title,
            visibility: visible(state, mode)
              ? "published"
              : state.publication.visibility === "sold"
                ? "sold"
                : "paused",
          }
        : undefined,
      cancelAtPeriodEnd: subscription?.cancel_at_period_end,
    },
  };
}

const limits = new Map<string, { until: number; count: number }>();
function limited(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || "local";
  const now = Date.now();
  if (limits.size > 1000)
    for (const [k, v] of limits) if (v.until <= now) limits.delete(k);
  let bucket = limits.get(ip);
  if (!bucket || bucket.until <= now) {
    if (limits.size >= 5000) return true;
    bucket = { until: now + 60000, count: 0 };
    limits.set(ip, bucket);
  }
  return ++bucket.count > 20;
}

function allowedOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (
    !origin ||
    origin !== req.nextUrl.protocol + "//" + req.headers.get("host")
  )
    return null;
  if (
    !process.env.VERCEL &&
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
  )
    return origin;
  return [
    "https://dealovr.vercel.app",
    process.env.DEALOVR_BILLING_ORIGIN,
    process.env.VERCEL_URL && "https://" + process.env.VERCEL_URL,
  ].includes(origin)
    ? origin
    : null;
}

export async function handleBilling(
  req: NextRequest,
  action: string,
  config: Config | null,
) {
  try {
    if (action === "webhook" && req.method === "POST")
      return await receive(req, config);
    const statusRequest = action === "status" && req.method === "GET";
    if (
      !statusRequest &&
      (req.method !== "POST" ||
        ![
          "portal",
          "checkout",
          "publish",
          "pause",
          "resume",
          "sold",
          "backup",
          "recover",
        ].includes(action))
    )
      return fail("Unknown billing action.", 404);
    if (!config)
      return statusRequest
        ? json({ mode: "disabled", ...none })
        : fail("Stripe billing is not configured.", 503);
    const { mode, stripe } = config;
    const secure = req.nextUrl.protocol === "https:";
    const cookie = (secure ? "__Host-" : "") + "dealovr-billing-" + mode;
    const existing = req.cookies.get(cookie)?.value;
    if (!statusRequest && !valid(existing))
      return fail("Enable cookies and reload your listing.", 409);
    const secret = valid(existing) ? existing : randomBytes(32).toString("hex");
    const owner = hash(secret);
    const path = keyOf(mode, owner);
    const origin = allowedOrigin(req);
    if (!statusRequest) {
      if (
        !origin ||
        req.headers.get("content-type")?.split(";")[0] !== "application/json"
      )
        return fail("Open billing on Dealovr.", 403);
      if (
        Number(req.headers.get("content-length")) >
        (action === "publish" ? 3200000 : 8192)
      )
        return fail("Invalid request.", 413);
      if (limited(req)) return fail("Please try again in a minute.", 429);
    }
    const record = valid(existing) ? await config.store.read(path) : null;
    // A one-time backup can restore the browser binding without a local draft.
    // The random decryption key belongs only to the seller. Never send it in a URL.
    const options = {
      secure,
      httpOnly: true,
      sameSite: "lax" as const,
      path: "/",
      maxAge: 365 * 86400,
    };
    if (action === "recover") {
      if (record)
        return fail(
          "This browser already has a plan. Use another browser.",
          409,
        );
      const code = (await req.json().catch(() => null))?.code;
      const invalid = () =>
        fail("Check your recovery code. Each code works once.", 403);
      if (
        typeof code !== "string" ||
        !/^([a-f0-9]{64})[.]([a-f0-9]{64})$/.test(code)
      )
        return invalid();
      const [target, key] = code.split(".");
      const accountPath = keyOf(mode, target);
      const account = await config.store.read(accountPath);
      if (!account?.data.backup) return invalid();
      const result = await compactDecrypt(
        account.data.backup,
        Buffer.from(key, "hex"),
        {
          keyManagementAlgorithms: ["dir"],
          contentEncryptionAlgorithms: ["A256GCM"],
        },
      ).catch(() => null);
      if (!result) return invalid();
      const restored = Buffer.from(result.plaintext).toString("utf8");
      if (!valid(restored) || hash(restored) !== target) return invalid();
      // If a concurrent status sync updated the owner record, consume only
      // the same code. A second redemption or replacement must still fail.
      let latest = account;
      for (let attempt = 0; ; attempt++) {
        try {
          await config.store.write(
            accountPath,
            { ...latest.data, backup: undefined },
            latest.etag,
          );
          break;
        } catch (e) {
          if (!(e instanceof BlobPreconditionFailedError) || attempt >= 2)
            throw e;
          const fresh = await config.store.read(accountPath);
          if (
            !fresh ||
            fresh.data.backup !== account.data.backup ||
            fresh.data.session !== account.data.session
          )
            return invalid();
          latest = fresh;
        }
      }
      const response = json({ restored: true });
      response.cookies.set(cookie, restored, options);
      return response;
    }
    const current = record ? await reconcile(config, owner, record) : null;
    if (action === "backup") {
      if (!current?.publicStatus.portal)
        return fail("No subscription in this browser.", 403);
      const key = randomBytes(32);
      const backup = await new CompactEncrypt(Buffer.from(secret))
        .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
        .encrypt(key);
      await config.store.write(
        path,
        { ...current.state, backup },
        current.etag,
      );
      return json({ code: owner + "." + key.toString("hex") });
    }
    if (statusRequest) {
      const response = json(current?.publicStatus || { mode, ...none });
      response.cookies.set(cookie, secret, options);
      return response;
    }
    if (["publish", "pause", "resume", "sold"].includes(action)) {
      if (!current)
        return fail(
          "Open your active subscription in the original browser.",
          403,
        );
      const old = current.state.publication;
      let publication: Publication;
      if (action === "publish" || action === "resume") {
        if (!eligible(current.state, mode))
          return fail(
            "Wait for a paid, active subscription before publishing.",
            403,
          );
        const body = await req.json().catch(() => null);
        if (body?.confirm !== true) return fail("Confirm public visibility.");
        if (action === "resume") {
          if (!old || old.visibility !== "paused" || body.id !== old.content.id)
            return fail("Refresh to check your current listing.", 409);
          publication = { ...old, visibility: "published" };
        } else {
          publication = await prepare(config, owner, old, body.listing);
        }
      } else {
        if (!old || old.visibility === "sold")
          return fail("Listing unavailable.", 404);
        publication = {
          ...old,
          visibility: action === "sold" ? "sold" : "paused",
        };
      }
      await config.store.write(
        path,
        { ...current.state, publication },
        current.etag,
      );
      return json({
        id: publication.content.id,
        visibility: publication.visibility,
      });
    }
    if (action === "portal") {
      if (!current?.publicStatus.portal || !current.customer)
        return fail("No billing account in this browser.", 404);
      const settings = config.portalConfiguration
        ? await stripe.billingPortal.configurations.retrieve(
            config.portalConfiguration,
          )
        : (
            await stripe.billingPortal.configurations.list({
              is_default: true,
              active: true,
              limit: 1,
            })
          ).data[0];
      if (
        !settings?.active ||
        settings.livemode !== (mode === "live") ||
        settings.features.subscription_update.enabled ||
        !settings.features.subscription_cancel.enabled
      )
        return fail(
          "The portal is unavailable. Contact Dealovr to manage renewal.",
          503,
        );
      const portal = await stripe.billingPortal.sessions.create({
        customer: current.customer,
        return_url: origin + "/dashboard/subscription",
        configuration: settings.id,
      });
      return json({ url: portal.url });
    }
    const payload = await req.json().catch(() => null);
    const plan = payload?.plan;
    if (!planName(plan)) return fail("Choose a listing plan.");
    const input = payload?.listing;
    if (
      typeof input?.title !== "string" ||
      !input.title.trim() ||
      input.title.length > 100 ||
      typeof input.summary !== "string" ||
      !input.summary.trim() ||
      input.summary.length > 1000 ||
      !Number.isSafeInteger(input.price) ||
      input.price < 1 ||
      input.price > 99999999999
    )
      return fail(
        "Check your title, summary and asking price before checkout.",
      );
    const listing = {
      title: input.title.trim(),
      summary: input.summary.trim(),
      price: input.price,
    };
    if (current) {
      if (current.publicStatus.status === "open") {
        if (current.publicStatus.plan === plan && current.session.url) {
          await config.store.write(
            path,
            { session: current.session.id, status: "open", listing },
            current.etag,
          );
          return json({ url: current.session.url });
        }
        // Only one payable link may exist for a browser at a time.
        await stripe.checkout.sessions.expire(current.session.id);
      } else if (current.publicStatus.status !== "canceled")
        return fail(
          "Check your existing subscription before starting another.",
          409,
        );
    }
    const metadata = { market: "dealovr-us", owner, plan };
    const checkout = await stripe.checkout.sessions.create(
      {
        mode: "subscription",
        client_reference_id: owner,
        metadata,
        subscription_data: { metadata },
        // US listing plans have fixed USD prices, independent of the shared account defaults.
        adaptive_pricing: { enabled: false },
        automatic_tax: { enabled: mode === "live" },
        billing_address_collection: "required",
        line_items: [await lineItem(config, plan)],
        success_url: origin + "/create-listing?checkout=success",
        cancel_url: origin + "/create-listing?checkout=cancel",
      },
      {
        idempotencyKey:
          "dealovr-" + hash(owner + ":" + (record?.data.session || "initial")),
      },
    );
    if (
      !checkout.url ||
      checkout.status !== "open" ||
      sessionPlan(checkout, owner, mode) !== plan
    )
      throw Error("Unavailable checkout");
    // Never return a payable URL until its browser binding is durable.
    await config.store.write(
      path,
      { session: checkout.id, status: "open", listing },
      current?.etag,
    );
    return json({ url: checkout.url });
  } catch (e) {
    if (e instanceof InvalidPublication) return fail(e.message);
    if (
      e instanceof BlobPreconditionFailedError ||
      e instanceof Stripe.errors.StripeIdempotencyError
    )
      return fail("Billing changed. Refresh and retry.", 409);
    console.error(
      "Dealovr billing error",
      e instanceof Error ? e.name : "unknown",
    );
    return fail("Unable to reach billing. Try again shortly.", 503);
  }
}

async function receive(req: NextRequest, config: Config | null) {
  if (!config?.webhook) return fail("Webhook unavailable.", 503);
  const { stripe, mode } = config;
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      await req.text(),
      req.headers.get("stripe-signature") || "",
      config.webhook,
    );
  } catch {
    return fail("Invalid webhook signature.");
  }
  const ok = () => json({ received: true });
  if (event.livemode !== (mode === "live")) return ok();
  let subscription: Stripe.Subscription | undefined;
  let metadata: Stripe.Metadata | null | undefined;
  let risk = false;
  let paidSession: string | undefined, paidSubscription: string | undefined;
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
    case "checkout.session.async_payment_failed":
      metadata = event.data.object.metadata;
      if (
        event.type !== "checkout.session.async_payment_failed" &&
        event.data.object.payment_status === "paid"
      )
        paidSession = event.data.object.id;
      break;
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
    case "customer.subscription.paused":
    case "customer.subscription.resumed":
      subscription = event.data.object;
      break;
    case "invoice.paid":
    case "invoice.payment_failed": {
      // Ignore other products on this account before performing any lookup.
      const invoice = event.data.object as Stripe.Invoice & {
        parent?: {
          subscription_details?: {
            metadata?: Stripe.Metadata;
            subscription?: string;
          };
        };
      };
      metadata =
        invoice.subscription_details?.metadata ||
        invoice.parent?.subscription_details?.metadata;
      if (event.type === "invoice.paid")
        paidSubscription =
          objectId(invoice.subscription) ||
          invoice.parent?.subscription_details?.subscription;
      break;
    }
    case "charge.refunded":
    case "charge.dispute.created":
    case "radar.early_fraud_warning.created": {
      risk = true;
      const chargeId =
        event.type === "charge.refunded"
          ? event.data.object.id
          : objectId(event.data.object.charge);
      if (!chargeId) return ok();
      const invoiceId = objectId(
        (await stripe.charges.retrieve(chargeId)).invoice,
      );
      if (!invoiceId) return ok();
      const invoice = await stripe.invoices.retrieve(invoiceId);
      if (invoice.subscription_details?.metadata?.market !== "dealovr-us")
        return ok();
      const subId = objectId(invoice.subscription);
      if (subId) subscription = await stripe.subscriptions.retrieve(subId);
      break;
    }
    default:
      return ok();
  }
  metadata = metadata || subscription?.metadata;
  const owner = metadata?.owner;
  if (metadata?.market !== "dealovr-us" || !valid(owner)) return ok();
  const record = await config.store.read(keyOf(mode, owner));
  if (!record) return fail("Waiting for checkout.", 503);
  await reconcile(config, owner, record, {
    heldSubscription: risk ? subscription?.id : undefined,
    paidSession,
    paidSubscription,
  });
  return ok();
}
