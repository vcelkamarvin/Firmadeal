"use client";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  CircleCheck,
  ExternalLink,
  LockKeyhole,
  RefreshCw,
  Users,
  Handshake,
  CalendarDays,
} from "lucide-react";
import { useUser } from "./state";
import { rates, provenance } from "../core/market";
import { usd } from "../core/data";
import { track } from "./analytics";
import { usePreviewActivity } from "./sharing";
import "./billing.css";

export const plans = [
  {
    name: "Monthly",
    price: 79,
    months: 1,
    detail: "Standard placement",
    benefits: [
      "One business listing",
      "Direct buyer inquiries",
      "Listing views",
    ],
  },
  {
    name: "Annual",
    price: 399,
    months: 12,
    detail: "Priority placement",
    benefits: [
      "Everything in Monthly",
      "Buyer matching",
      "Document room and reporting",
    ],
  },
  {
    name: "Premium Annual",
    price: 799,
    months: 12,
    detail: "Featured placement",
    benefits: [
      "Everything in Annual",
      "Detailed valuation report",
      "Priority support",
    ],
  },
];
type Status = {
  mode: "disabled" | "test" | "live";
  status: string;
  plan?: string;
  active: boolean;
  portal: boolean;
  periodEnd?: number;
  cancelAtPeriodEnd?: boolean;
};
function useBilling() {
  const {
    data: { draft },
  } = useUser();
  const [info, set] = useState<Status>(),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [revision, reload] = useState(0);
  useEffect(() => {
    let stopped = false,
      attempt = 0,
      timer: ReturnType<typeof setTimeout>;
    const load = async () => {
      try {
        const response = await fetch("/api/billing/status", {
          cache: "no-store",
        });
        const r = await response.json();
        if (!response.ok || !["live", "test", "disabled"].includes(r.mode))
          throw Error();
        if (stopped) return;
        fail("");
        set(r);
        if (
          (r.status === "processing" ||
            (r.status === "open" &&
              location.search.includes("checkout=success"))) &&
          attempt++ < 5
        )
          timer = setTimeout(load, 2500);
      } catch {
        if (!stopped)
          fail("Couldn’t verify billing. Your draft is still saved.");
      }
    };
    load();
    const resume = (e: PageTransitionEvent) => {
      if (e.persisted) {
        wait(false);
        reload((n) => n + 1);
      }
    };
    window.addEventListener("pageshow", resume);
    return () => {
      stopped = true;
      clearTimeout(timer);
      window.removeEventListener("pageshow", resume);
    };
  }, [revision]);
  async function open(action: "checkout" | "portal", plan?: string) {
    if (!info || busy || info.mode === "disabled") return;
    fail("");
    wait(true);
    try {
      const res = await fetch("/api/billing/" + action, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan,
          listing:
            action === "checkout"
              ? {
                  title: draft.title,
                  summary: draft.summary,
                  price: Number(draft.price),
                }
              : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        fail(data.error || "Unable to open Stripe.");
        wait(false);
        return;
      }
      const target = new URL(data.url);
      if (
        target.protocol !== "https:" ||
        !["checkout.stripe.com", "billing.stripe.com"].includes(target.hostname)
      )
        throw Error();
      location.assign(target.href);
    } catch {
      fail("Stripe didn’t open. Please check your connection and try again.");
      wait(false);
    }
  }
  return {
    info,
    error,
    busy,
    open,
    refresh: () => {
      fail("");
      reload((n) => n + 1);
    },
  };
}
type Billing = ReturnType<typeof useBilling>;
function Warning({ billing: b }: { billing: Billing }) {
  return b.error ? (
    <div role="alert">
      {b.error}
      <button className="link" onClick={b.refresh}>
        <RefreshCw size={15} /> Try again
      </button>
    </div>
  ) : null;
}
function Manage({ billing: b }: { billing: Billing }) {
  const s = b.info;
  if (!s) return <p role="status">Checking your plan…</p>;
  return (
    <div className="box planState">
      <small>
        {s.mode === "test" ? "Stripe test mode" : "Dealovr subscription"}
      </small>
      <h2>
        {s.plan} · {s.active ? "Active" : s.status.replaceAll("_", " ")}
      </h2>
      {s.periodEnd && s.active && (
        <p>
          {s.cancelAtPeriodEnd ? "Ends" : "Renews"}{" "}
          {new Date(s.periodEnd * 1000).toLocaleDateString("en-US", {
            dateStyle: "long",
          })}
        </p>
      )}
      {s.status === "processing" && (
        <p>Waiting for payment confirmation. You don’t need to pay again.</p>
      )}
      <div className="actions">
        {s.portal && (
          <button
            disabled={b.busy}
            className="primary"
            onClick={() => b.open("portal")}
          >
            Manage subscription <ExternalLink size={16} />
          </button>
        )}
        {s.status === "open" && (
          <button
            disabled={b.busy}
            className="primary"
            onClick={() => b.open("checkout", s.plan)}
          >
            Resume checkout <ArrowRight size={16} />
          </button>
        )}
        <button disabled={b.busy} className="link" onClick={b.refresh}>
          <RefreshCw size={15} />
          Check status
        </button>
      </div>
    </div>
  );
}
export function Subscription() {
  const billing = useBilling(),
    { data, update } = useUser();
  const s = billing.info;
  return (
    <>
      <Warning billing={billing} />
      {s && s.status !== "none" ? (
        <Manage billing={billing} />
      ) : s ? (
        <div className="box">
          <h2>
            {s.mode === "disabled" && data.draft.plan
              ? data.draft.plan + " · Demo"
              : "No active subscription"}
          </h2>
          <p>
            {s.mode === "disabled"
              ? "Checkout is in preview. No payment is collected."
              : "Subscriptions opened in this browser appear here."}
          </p>
          <div className="actions">
            <a href="/pricing" className="primary">
              Review plans
            </a>
            {s.mode === "disabled" && data.draft.plan && (
              <button
                onClick={() =>
                  update({
                    draft: { ...data.draft, plan: "", status: "Paused" },
                  })
                }
              >
                Cancel demo plan
              </button>
            )}
          </div>
        </div>
      ) : (
        !billing.error && <p>Checking your plan…</p>
      )}
    </>
  );
}

function Expectations({ industry = "" }: { industry?: string }) {
  const [chosen, pick] = useState<string>();
  const activity = usePreviewActivity();
  const sector = chosen ?? (Object.hasOwn(rates, industry) ? industry : "");
  const rate = rates[sector];
  return (
    <div className="expectations">
      <div className="between">
        <h2>What to expect</h2>
        <select
          aria-label="Industry benchmark"
          value={sector}
          onChange={(e) => pick(e.target.value)}
        >
          <option value="">All US industries</option>
          {Object.keys(rates).map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
      <div className="benchmarks">
        <div>
          <span>
            <Users /> Listing reach
          </span>
          <strong>
            {activity
              ? activity.views +
                " unique " +
                (activity.views === 1 ? "browser" : "browsers")
              : "By invitation"}
          </strong>
          <p>
            {activity
              ? "Last count for your latest preview. Repeat visits from the same browser count once."
              : "0 automatic public views during preview. Share your link to reach buyers and track visits."}
          </p>
          <a href="/dashboard/messages">
            {activity ? "See buyer messages" : "Open inbox"} →
          </a>
        </div>
        <div>
          <span>
            <Handshake />{" "}
            {activity?.firstOffer ? "First offer" : "Buyer search"}
          </span>
          <strong>{activity?.firstOffer || "1–4 months"}</strong>
          <p>
            {activity?.firstOffer
              ? "Time to the first indicative offer on your latest shared preview."
              : "Sunbelt Wisconsin allows this long to find and screen buyers. First offers can come earlier or later."}
          </p>
          {activity?.firstOffer ? (
            <a href="/dashboard/messages">Review offer →</a>
          ) : (
            <a
              href="https://www.sunbeltwi.com/blog/how-long-to-sell-business-wisconsin"
              target="_blank"
              rel="noreferrer"
            >
              Sunbelt Wisconsin ↗
            </a>
          )}
        </div>
        <div>
          <span>
            <CalendarDays /> {rate ? "Time on market" : "Time to close"}
          </span>
          <strong>{rate?.days || 170} days</strong>
          <p>
            {rate
              ? "Median time on market for " +
                rate.sales.toLocaleString("en-US") +
                " reported US sales in " +
                sector.toLowerCase() +
                " in 2025."
              : "Median time to close for reported US business sales in 2025."}
          </p>
          <a
            href={
              rate
                ? provenance.source
                : "https://www.bizbuysell.com/blog/2025-year-in-review/"
            }
            target="_blank"
            rel="noreferrer"
          >
            BizBuySell ↗
          </a>
        </div>
      </div>
      <small>
        Market benchmarks apply across plans. No plan guarantees views, offers
        or a sale.
      </small>
    </div>
  );
}
export function Pricing({ industry }: { industry?: string }) {
  const { data, saveBeforeNavigation, ready } = useUser();
  const { info } = useBilling();
  const live = info?.mode === "live";
  function start(plan: string) {
    if (!ready) return;
    track("pricing_plan_selected");
    if (info?.active) return location.assign("/dashboard/subscription");
    if (
      saveBeforeNavigation({
        draft: {
          ...data.draft,
          plan,
          step: data.draft.step === "5" ? "4" : data.draft.step || "1",
        },
      })
    )
      location.assign("/create-listing");
  }
  return (
    <section id="plans" className="pricingPage">
      <div className="tiers">
        {plans.map((p, i) => (
          <div className={"tier " + (i === 1 ? "bestValue" : "")} key={p.name}>
            <div className="between">
              <h3>{p.name}</h3>
              {i === 1 && <span className="saving">Save 58%</span>}
            </div>
            <div className="planPrice">
              <strong>{usd(p.price)}</strong> / {i ? "year" : "month"}
            </div>
            <small>
              {i
                ? "$" +
                  (p.price / 12).toFixed(2) +
                  " per month, billed annually"
                : "Billed monthly"}
            </small>
            <button
              className={i === 1 ? "primary" : "secondary"}
              disabled={!ready}
              onClick={() => start(p.name)}
            >
              {info?.active
                ? "Manage plan"
                : data.draft.step
                  ? "Continue listing"
                  : "Start free draft"}{" "}
              <ArrowRight size={16} />
            </button>
            <b>{p.detail}</b>
            {p.benefits.map((s) => (
              <div className="line" key={s}>
                <Check size={16} />
                {s}
              </div>
            ))}
          </div>
        ))}
      </div>
      <small className="planTerms">
        {live
          ? "Prices in USD plus applicable tax. Auto-renews until canceled."
          : "Preview only · No live billing or public placement."}{" "}
        Annual savings compared with 12 monthly payments.
      </small>
      <Expectations industry={industry || data.draft.industry} />
    </section>
  );
}

export function CheckoutStep({ complete }: { complete: () => void }) {
  const { data, update, saveBeforeNavigation } = useUser();
  const billing = useBilling(),
    s = billing.info;
  const draft = data.draft,
    plan = plans.find((p) => p.name === draft.plan);
  const [returnState] = useState(() =>
    typeof window !== "undefined"
      ? new URLSearchParams(location.search).get("checkout")
      : "",
  );
  const blocked = s && !["none", "open", "canceled"].includes(s.status);
  useEffect(() => {
    if (!s?.active || returnState !== "success" || draft.paidPlan === s.plan)
      return;
    update({
      draft: {
        ...draft,
        status: "In review",
        step: "5",
        paidPlan: s.plan || "",
        plan: s.plan || "",
      },
    });
    track("checkout_completed");
  }, [s, returnState, draft, update]);
  if (blocked)
    return (
      <>
        <Warning billing={billing} />
        <Manage billing={billing} />
        {s.active && (
          <div className="verified">
            <CircleCheck size={22} />
            Your subscription is active.{" "}
            <a className="link" href="/dashboard/listings">
              My listing →
            </a>
          </div>
        )}
      </>
    );
  return (
    <section className="selectPlan">
      {returnState === "cancel" && (
        <p role="status">Checkout canceled. Your draft is saved.</p>
      )}
      <p>One listing. No sales commission.</p>
      {plans.map((p) => (
        <button
          type="button"
          className="planOption"
          key={p.name}
          aria-label={"Choose " + p.name}
          aria-pressed={p.name === draft.plan}
          onClick={() => {
            update({ draft: { ...draft, plan: p.name } });
            track("pricing_plan_selected");
            requestAnimationFrame(() =>
              document
                .getElementById("pay")
                ?.scrollIntoView({ block: "nearest" }),
            );
          }}
        >
          <span className="choiceMark">
            {draft.plan === p.name && <Check size={14} />}
          </span>
          <span>
            <span className="between">
              <b>{p.name}</b>
              <b>
                {usd(p.price)} / {p.months === 1 ? "month" : "year"}
              </b>
            </span>
            <small>
              {p.detail} ·{" "}
              {p.months === 1
                ? "Monthly billing"
                : p.name === "Annual"
                  ? "Save $549 vs. 12 monthly payments"
                  : "Includes priority support"}
            </small>
          </span>
        </button>
      ))}
      <Warning billing={billing} />
      {plan && (
        <div id="pay" className="box soft">
          {s?.mode === "disabled" ? (
            <>
              <small>Demo only. No charge or public listing.</small>
              <button
                className="primary"
                onClick={() => {
                  track("checkout_started");
                  track("checkout_completed");
                  track("demo_listing_submitted");
                  complete();
                }}
              >
                Submit demo listing <ArrowRight size={16} />
              </button>
            </>
          ) : s ? (
            <>
              <small>
                {s.mode === "test"
                  ? "Stripe test mode · No real charges. "
                  : ""}
                {usd(plan.price)} per {plan.months === 1 ? "month" : "year"}{" "}
                plus applicable tax. Renews automatically until canceled.
                Checkout saves your title, summary and asking price privately
                for review. Publication is manual.
              </small>
              <button
                className="primary"
                disabled={billing.busy}
                onClick={() => {
                  if (!saveBeforeNavigation({ draft })) return;
                  track("checkout_started");
                  void billing.open("checkout", plan.name);
                }}
              >
                <LockKeyhole size={16} />
                {billing.busy ? "Opening Stripe…" : "Continue to Stripe"}
              </button>
            </>
          ) : (
            !billing.error && <small>Checking your plan…</small>
          )}
        </div>
      )}
      <details>
        <summary>Reach, offers & sale timing</summary>
        <Expectations industry={draft.industry} />
      </details>
    </section>
  );
}
