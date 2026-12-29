import { createHmac } from "node:crypto";

export const guides = {
  de: {
    amount: 3800,
    currency: "eur",
    name: "Firmadeal · Unternehmensverkauf & Nachfolge · 48 Seiten",
  },
  us: {
    amount: 1999,
    currency: "usd",
    name: "Dealovr · Selling Your Business · 48 pages",
  },
  "buyer-de": {
    amount: 3800,
    currency: "eur",
    name: "Firmadeal · Ein profitables Unternehmen kaufen · 48 Seiten",
  },
  "buyer-us": {
    amount: 1999,
    currency: "usd",
    name: "Dealovr · How to Buy a Profitable Small Business · 48 pages",
  },
} as const;
type Market = keyof typeof guides;
export function credentials() {
  const key = process.env.FD_BOOK_TEST_SECRET || "";
  const pk = process.env.FD_BOOK_TEST_PUBLIC || "";
  if (
    !/^(?:rkcs|rk|sk)_test_[a-zA-Z0-9]+$/.test(key) ||
    !/^pk_test_[a-zA-Z0-9]+$/.test(pk)
  )
    throw Error("Sandbox unavailable");
  return { key, pk };
}
export function checkoutData(market: Market) {
  const g = guides[market];
  return new URLSearchParams({
    mode: "payment",
    ui_mode: "embedded_page",
    redirect_on_completion: "never",
    "allowed_payment_method_types[0]": "card",
    "adaptive_pricing[enabled]": "false",
    "line_items[0][price_data][currency]": g.currency,
    "line_items[0][price_data][unit_amount]": String(g.amount),
    "line_items[0][price_data][product_data][name]": g.name,
    "line_items[0][quantity]": "1",
    locale: market === "de" || market === "buyer-de" ? "de" : "en",
    "metadata[guide]": "guide48-" + market,
  });
}
export type Session = {
  id: string;
  mode: string;
  ui_mode: string;
  livemode: boolean;
  amount_total: number;
  currency: string;
  status: string;
  payment_status: string;
  client_secret?: string;
  metadata?: { guide?: string };
  payment_intent?: {
    status: string;
    latest_charge?: {
      paid: boolean;
      refunded: boolean;
      amount_refunded: number;
      disputed: boolean;
    };
  };
};
export function matches(s: Session, market: Market) {
  const g = guides[market];
  return (
    s.livemode === false &&
    /^cs_test_[a-zA-Z0-9]+$/.test(s.id) &&
    s.mode === "payment" &&
    s.ui_mode === "embedded_page" &&
    s.currency === g.currency &&
    s.amount_total === g.amount &&
    s.metadata?.guide === "guide48-" + market
  );
}
export function entitled(s: Session, market: Market) {
  const c = s.payment_intent?.latest_charge;
  return (
    matches(s, market) &&
    s.status === "complete" &&
    s.payment_status === "paid" &&
    s.payment_intent?.status === "succeeded" &&
    c?.paid === true &&
    c.refunded === false &&
    c.amount_refunded === 0 &&
    c.disputed === false
  );
}
export async function session(market: Market, nonce: string, receipt?: string) {
  const { key, pk } = credentials();
  if (!/^[a-f0-9]{64}$/.test(nonce)) throw Error("Invalid attempt");
  // The browser receives a signed reference, never a trusted payment result.
  const idem = createHmac("sha256", key)
    .update("guide48:" + market + ":" + nonce)
    .digest("hex");
  const headers = {
    Authorization: "Bearer " + key,
    "Stripe-Version": "2026-12-16.endive",
  };
  const url = "https://api.stripe.com/v1/checkout/sessions";
  const opts = {
    cache: "no-store" as const,
    redirect: "error" as const,
    signal: AbortSignal.timeout(12000),
  };
  async function parse(res: Response) {
    if (!res.ok) throw Error("Stripe unavailable");
    const s: Session = await res.json();
    if (!matches(s, market)) throw Error("Session mismatch");
    return s;
  }
  if (!receipt) {
    const s = await parse(
      await fetch(url, {
        ...opts,
        headers: { ...headers, "Idempotency-Key": idem },
        method: "POST",
        body: checkoutData(market),
      }),
    );
    if (!s.client_secret?.startsWith(s.id + "_secret_"))
      throw Error("Checkout unavailable");
    return {
      pk,
      clientSecret: s.client_secret,
      receipt:
        s.id +
        "." +
        createHmac("sha256", key)
          .update(idem + ":" + s.id)
          .digest("hex"),
    };
  }
  const [id, tag, extra] = receipt.split(".");
  if (
    extra !== undefined ||
    !/^cs_test_[a-zA-Z0-9]{10,150}$/.test(id) ||
    tag !==
      createHmac("sha256", key)
        .update(idem + ":" + id)
        .digest("hex")
  )
    throw Error("Invalid receipt");
  const current = await parse(
    await fetch(url + "/" + id + "?expand%5B%5D=payment_intent.latest_charge", {
      ...opts,
      headers,
    }),
  );
  return { paid: current.id === id && entitled(current, market) };
}
