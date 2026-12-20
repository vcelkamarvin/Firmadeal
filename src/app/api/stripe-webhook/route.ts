import { db, reply } from "@/lib/sellerServer";
import { testConfigured, outcome } from "@/lib/salePayment";
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";

import { Resend } from "resend";
import { buildTrialEndingEmail } from "@/lib/emails";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.firmadeal.de";

const PLAN_PRICES: Record<string, string> = {
  monthly: "39",
  yearly: "189",
  test: "87",
};

export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json({ error: "No signature" }, { status: 400 });
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!,
    );
  } catch (err) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type.startsWith("checkout.session.")) {
    const session = event.data
      .object as import("stripe").Stripe.Checkout.Session;
    if (session.metadata?.flow !== "seller-v2") {
      if (
        event.account ||
        event.livemode !== session.livemode ||
        !event.id ||
        !session.id
      )
        return reply({}, 403);
      // NEVER infer ownership from listing_id or a success redirect.
      const { error } = await db().from("checkout_review").upsert(
        {
          event_id: event.id,
          session_id: session.id,
          live: event.livemode,
          kind: event.type,
          payment_status: session.payment_status,
          amount_total: session.amount_total,
          currency: session.currency,
        },
        { onConflict: "event_id", ignoreDuplicates: true },
      );
      return error ? reply({}, 503) : reply({ heldForReview: true }, 202);
    }
    if (!testConfigured() || event.livemode || event.account)
      return reply({}, 403);
    const result = outcome(session, event.type);
    if (!result) return reply({ ignored: true });
    const { order, owner, revision } = session.metadata;
    const { data, error } = await db().rpc("settle_seller_order", {
      order_key: order,
      account_key: owner,
      version_key: revision,
      session_key: session.id,
      result,
    });
    if (error || !data) return reply({}, 503);
    return reply({ received: true });
  }
  if (!event.livemode) return reply({ ignored: true });
  const supabase = db();
  const obj = event.data.object as any;
  switch (event.type) {
    // Trial ending soon
    case "customer.subscription.trial_will_end": {
      const subId = obj.id as string;
      const trialEndTs =
        (obj.trial_end as number) ?? Date.now() / 1000 + 3 * 86400;
      const trialEndDate = new Date(trialEndTs * 1000).toLocaleDateString(
        "de-DE",
        {
          day: "numeric",
          month: "long",
        },
      );

      const { data: rows } = await supabase.rpc("get_listing_for_webhook", {
        p_stripe_subscription_id: subId,
      });

      const listing = Array.isArray(rows) ? rows[0] : null;
      if (!listing) break;

      const { data: sellerEmail } = await supabase.rpc(
        "get_listing_seller_email",
        { p_listing_id: listing.id },
      );

      if (sellerEmail) {
        const resend = new Resend(process.env.RESEND_API_KEY);
        const price = PLAN_PRICES[listing.plan ?? "monthly"] ?? "39";
        resend.emails
          .send({
            from: "noreply@firmadeal.de",
            to: sellerEmail as string,
            subject: "⚠️ Ihr Testzeitraum endet in 3 Tagen",
            html: buildTrialEndingEmail({
              price,
              trialEndDate,
              viewsCount: listing.views_count ?? 0,
              inquiriesCount: listing.inquiries_count ?? 0,
              transferabilityScore: listing.transferability_score ?? null,
              dashboardUrl: `${SITE_URL}/dashboard`,
            }),
          })
          .catch((err) =>
            console.error(
              "[resend] webhook email failed:",
              err?.message ?? err,
            ),
          );
      }
      break;
    }

    // Payment succeeded after trial — clear trial marker
    case "invoice.payment_succeeded": {
      const subId = obj.subscription as string;
      if (subId) {
        await supabase.rpc("clear_trial_after_payment", {
          p_stripe_subscription_id: subId,
        });
      }
      break;
    }

    // Subscription cancelled — expire listing
    case "customer.subscription.deleted": {
      await supabase.rpc("expire_listing_on_subscription_deleted", {
        p_stripe_subscription_id: obj.id as string,
      });
      break;
    }

    // Payment failed — pause listing
    case "invoice.payment_failed": {
      const subId = obj.subscription as string;
      if (subId) {
        await supabase.rpc("pause_listing_on_payment_failed", {
          p_stripe_subscription_id: subId,
        });
      }
      break;
    }
  }

  return NextResponse.json({ received: true });
}

export const preferredRegion = "auto";
