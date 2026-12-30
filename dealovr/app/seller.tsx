"use client";
import { ShareDraft } from "./sharing";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Calculator,
  Tag,
  Check,
  LockKeyhole,
  ImagePlus,
  Trash2,
  ArrowLeft,
  ShieldCheck,
  Utensils,
  Sparkles,
  Wrench,
  Trees,
} from "lucide-react";
import {
  states,
  industries,
  slug,
  usd,
  inventory,
  detailUrl,
} from "../core/data";
import { industryPath } from "../core/industries";
import { rates } from "../core/market";
import { commission } from "../shared/firmadeal-model";
import { useUser, Form } from "./state";
import { Steps, IndustryArt } from "./steps";
import { track } from "./analytics";
import "./seller.css";
import "./onboarding.css";

import {
  plans,
  Pricing,
  CheckoutStep,
  Expectations,
  PublicationPanel,
  ContinueToPlan,
  useBilling,
} from "./billing";
function Industry({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label>
      What type of business do you own?
      <select value={value} required onChange={(e) => onChange(e.target.value)}>
        <option value="">Select an industry</option>
        {Object.keys(rates).map((x) => (
          <option key={x}>{x}</option>
        ))}
        <optgroup label="Custom multiple">
          {[...industries.map((x) => x[2]), "Other"]
            .filter(
              (x) =>
                !rates[x] &&
                ![
                  "Commercial cleaning",
                  "Residential cleaning",
                  "Lawn care",
                ].includes(x),
            )
            .map((x) => (
              <option key={x}>{x}</option>
            ))}
        </optgroup>
      </select>
    </label>
  );
}
function Location({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label>
      State
      <select value={value || ""} onChange={(e) => onChange(e.target.value)}>
        <option value="">United States</option>
        {Object.entries(states)
          .sort((a, b) => a[1].localeCompare(b[1]))
          .map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
      </select>
    </label>
  );
}
const fields = {
  income: "Net income before tax",
  salary: "Owner salary",
  benefits: "Owner benefits",
  interest: "Interest expense",
  depreciation: "Depreciation",
  amortization: "Amortization",
  extras: "One-time expenses",
  personal: "Personal expenses",
};
const pct = (v: number) => v.toFixed(2) + "×";
function months(days: number) {
  const value = days / 30.44;
  return (
    (Math.abs(value - Math.round(value)) < 0.1
      ? Math.round(value)
      : value.toFixed(1)) + " months"
  );
}
function amount(v: Form) {
  const keys =
    v.basis === "Help"
      ? Object.keys(fields)
      : v.basis === "EBITDA"
        ? ["ebitda", "salary", "benefits", "extras", "personal"]
        : ["sde"];
  return keys.reduce((a, k) => a + Number(v[k] || 0), 0);
}
const preferences = [
  "Employees",
  "Customers",
  "Brand",
  "Local ownership",
  "Management",
  "Family involvement",
];
function Legacy({
  v,
  change,
}: {
  v: Form;
  change: (k: string, x: string) => void;
}) {
  const selected = (v.continuity || "").split("|").filter(Boolean);
  return (
    <div>
      <p>
        What should stay in place after the sale? Only you can see these
        preferences.
      </p>
      <div className="fields continuityOptions">
        {preferences.map((x) => (
          <label className="check" key={x}>
            <input
              type="checkbox"
              checked={selected.includes(x)}
              onChange={() =>
                change(
                  "continuity",
                  (selected.includes(x)
                    ? selected.filter((y) => y !== x)
                    : [...selected, x]
                  ).join("|"),
                )
              }
            />
            {x}
          </label>
        ))}
      </div>
      <div className="fields">
        <label>
          Transition period
          <input
            value={v.transition || ""}
            placeholder="e.g. 3 months"
            onChange={(e) => change("transition", e.target.value)}
          />
        </label>
        <label>
          Buyer experience
          <input
            value={v.experience || ""}
            placeholder="e.g. Team management"
            onChange={(e) => change("experience", e.target.value)}
          />
        </label>
      </div>
    </div>
  );
}
function readDollars(e: React.ClipboardEvent<HTMLInputElement>) {
  const value = e.clipboardData.getData("text").trim();
  if (!/^\$?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.00)?$/.test(value)) return;
  e.preventDefault();
  return value.replace(/[$,]/g, "").split(".")[0];
}
function Estimate({
  v,
  change,
  proceed,
  listing = false,
  mini = false,
}: {
  v: Form;
  change: (k: string, x: string) => void;
  proceed: () => void;
  listing?: boolean;
  mini?: boolean;
}) {
  const [help, setHelp] = useState(false);
  const manual = v.priceMode === "manual";
  const firstListing = listing;
  const [started, start] = useState(false),
    [invalid, setInvalid] = useState(false),
    [result, show] = useState(false);
  const rate = rates[v.industry],
    sde = amount(v),
    multiple = rate?.multiple || Number(v.multiple || 0);
  const estimate = Math.round((sde * Math.round(multiple * 100)) / 100);
  const valid =
    !!v.industry && sde > 0 && multiple > 0 && multiple <= 100 && estimate > 0;

  const quote = useRef<HTMLDivElement>(null);
  const basis = v.basis || "SDE";
  function input(k: string, l: string, required = false, min = 0) {
    return (
      <label key={k}>
        {l}
        <input
          type="number"
          inputMode={k === "multiple" ? "decimal" : "numeric"}
          onPaste={(e) => {
            if (k === "multiple") return;
            const parsed = readDollars(e);
            if (parsed === undefined) return;
            if (!started) {
              start(true);
              track(
                manual ? "listing_draft_price_started" : "valuation_started",
              );
            }
            change(k, parsed);
          }}
          step={k === "multiple" ? ".01" : "1"}
          min={min}
          max={
            ["multiple", "share", "recurring"].includes(k)
              ? 100
              : k === "years"
                ? 300
                : 999999999
          }
          required={required}
          value={v[k] || ""}
          placeholder={
            k === "sde" ? "e.g. 180,000" : k === "price" ? "e.g. 415,000" : "0"
          }
          onChange={(e) => change(k, e.target.value)}
        />
      </label>
    );
  }
  function setPriceMode(useManual: boolean) {
    if (useManual === manual) return;
    show(false);
    setInvalid(false);
    start(false);
    change("priceMode", useManual ? "manual" : "estimate");
    track(useManual ? "listing_draft_price_selected" : "valuation_selected");
  }
  return (
    <form
      className="estimate"
      id={mini ? "owner-calculator" : undefined}
      onChange={() => {
        if (!started) {
          start(true);
          track(manual ? "listing_draft_price_started" : "valuation_started");
        }
      }}
      onSubmit={(e) => {
        e.preventDefault();
        if (manual) {
          track("listing_draft_price_entered");
          proceed();
          return;
        }
        if (!valid) {
          setInvalid(true);
          return;
        }
        if (firstListing) {
          track("valuation_completed");
          proceed();
          return;
        }
        if (!result) {
          show(true);
          track("valuation_completed");
          requestAnimationFrame(() =>
            quote.current?.scrollIntoView({ block: "center" }),
          );
        } else proceed();
      }}
    >
      {!listing && (
        <>
          <div
            className="pricePaths"
            role="group"
            aria-label="Set an asking price"
          >
            <button
              type="button"
              aria-pressed={!manual}
              aria-label={
                manual ? "Estimate my price instead" : "Estimate my price"
              }
              onClick={() => setPriceMode(false)}
            >
              <Calculator aria-hidden="true" size={19} /> Estimate my price
            </button>
            <button
              type="button"
              aria-pressed={manual}
              aria-label="I know my asking price"
              onClick={() => setPriceMode(true)}
            >
              <Tag aria-hidden="true" size={19} /> I know my asking price
            </button>
          </div>
          <Industry
            value={v.industry || ""}
            onChange={(x) => change("industry", x)}
          />
        </>
      )}
      {manual ? (
        <>
          {input("price", "Asking price ($)", true, 1)}
          <button type="submit" className="primary">
            Create my private draft <ArrowRight size={17} />
          </button>
          <small className="ownerNote directNote">
            Free draft · You can change your price later.
          </small>
        </>
      ) : (
        <>
          {(help || basis !== "SDE") && (
            <label>
              How do you track earnings?
              <select
                value={basis}
                onChange={(e) => change("basis", e.target.value)}
              >
                <option value="SDE">I know my annual owner earnings</option>
                <option value="EBITDA">I know my EBITDA</option>
                <option value="Help">Help me calculate my earnings</option>
              </select>
            </label>
          )}
          {basis === "EBITDA" && (
            <small>
              EBITDA means earnings before interest, taxes, depreciation and
              amortization. Use your annual figure.
            </small>
          )}
          {basis === "SDE" ? (
            input("sde", "Annual owner earnings ($)", true, 1)
          ) : (
            <>
              <p>
                Include expenses already deducted from your starting figure.
                Count each expense once, for one working owner.
              </p>
              <div className="fields">
                {basis === "EBITDA" &&
                  input("ebitda", "Annual EBITDA", true, -999999999)}
                {Object.entries(fields)
                  .filter(
                    ([k]) =>
                      basis === "Help" ||
                      ["salary", "benefits", "extras", "personal"].includes(k),
                  )
                  .map(([k, l]) =>
                    input(
                      k,
                      l,
                      k === "income",
                      k === "income" ? -999999999 : 0,
                    ),
                  )}
              </div>
              <b>Estimated owner earnings · {usd(sde)}</b>
            </>
          )}
          {basis === "SDE" && !help && (
            <button
              type="button"
              className="basisHelp link"
              onClick={() => {
                setHelp(true);
                change("basis", "Help");
              }}
            >
              Help me calculate this
            </button>
          )}
          {v.industry && !rate && (
            <>
              <p>
                No benchmark available. Use a multiple or enter your asking
                price above.
              </p>
              {input("multiple", "Illustrative earnings multiple", true, 0.01)}
            </>
          )}
          {(!mini || result) && (
            <details>
              <summary>Optional details</summary>
              <div className="fields">
                {!listing && (
                  <Location
                    value={v.state}
                    onChange={(x) => change("state", x)}
                  />
                )}
                {input("revenue", "Annual revenue ($)")}
                {input("years", "Years in business")}
                {input("employees", "Employees")}
                {input("recurring", "Recurring revenue (%)")}
                {input("share", "Largest customer (%)")}
              </div>
              <small>
                These details carry over to your draft. They don’t change the
                national multiple.
              </small>
            </details>
          )}
          {valid && (!mini || result) && (
            <div
              ref={quote}
              id={mini ? "owner-result" : undefined}
              className="quote"
              aria-live="polite"
            >
              <div>
                {rate ? "Estimated business value" : "Illustrative value"}
                {v.state ? " · " + states[v.state] : ""}
              </div>
              <strong>{usd(estimate)}</strong>
              <div className="valuationBar" aria-hidden="true">
                {Array.from(
                  { length: Math.min(Math.ceil(multiple), 8) },
                  (_, i) => (
                    <i key={i} style={{ flex: Math.min(1, multiple - i) }} />
                  ),
                )}
              </div>
              <div className="between">
                <span>Annual owner earnings</span>
                <b>{usd(sde)}</b>
              </div>
              <div className="between">
                <span>
                  {rate ? "Average cash flow multiple" : "Your multiple"}
                </span>
                <b>{pct(multiple)}</b>
              </div>
              {rate && (
                <div className="between">
                  <span>Median time on market</span>
                  <b>
                    {months(rate.days)} · {rate.days} days
                  </b>
                </div>
              )}
              {rate && (
                <small>
                  <a
                    className="link"
                    href={rate.source}
                    target="_blank"
                    rel="noreferrer"
                  >
                    BizBuySell ↗
                  </a>{" "}
                  · {rate.sales} reported U.S. sales in 2025 · {v.industry}
                </small>
              )}
              {result && !mini && !listing && (
                <>
                  <dl>
                    <div>
                      <dt>Example commission (10%)</dt>
                      <dd>{usd(estimate * 0.1)}</dd>
                    </div>
                    <div>
                      <dt>Annual listing</dt>
                      <dd>$399</dd>
                    </div>
                    <div>
                      <dt>Difference in fees</dt>
                      <dd>{usd(estimate * 0.1 - 399)}</dd>
                    </div>
                  </dl>
                  <small>
                    Listing and brokerage services differ.{" "}
                    <a className="link" href={mini ? "/pricing#fees" : "#fees"}>
                      Adjust fees
                    </a>
                    .
                  </small>
                </>
              )}
            </div>
          )}
          {(result || invalid) && !valid && (
            <p role="alert">
              Enter a positive earnings amount and a valid multiple.
            </p>
          )}
          <button type="submit" className="primary">
            {firstListing
              ? "Use this estimate"
              : result && valid
                ? listing
                  ? "Prepare my draft"
                  : mini
                    ? "Create my private draft"
                    : "Create my free listing draft"
                : "Get my free valuation"}
            <ArrowRight size={17} />
          </button>
          {mini && (
            <small className="ownerNote">
              {result && valid
                ? "Free private draft · Listing plans from $79/month"
                : "No sign-up or credit card"}
            </small>
          )}
          {result && valid && (
            <>
              <details>
                <summary>How is this calculated?</summary>
                <p>
                  {rate
                    ? "Annual owner earnings multiplied by the average cash flow multiple for reported sales. One average gives a single estimate. The median time on market describes past listings, not your closing date."
                    : "This is your own assumption applied to annual owner earnings."}{" "}
                  This estimate excludes debt, excess cash and separate
                  property.
                </p>
              </details>
              <details>
                <summary>What could change the price?</summary>
                <p>
                  Repeat customers and a capable team may support a higher
                  price. Reliance on one customer or on you can reduce it.
                  Prepare three years of records and document how the team
                  works.
                </p>
              </details>
            </>
          )}
        </>
      )}
    </form>
  );
}
export function Savings({ price = 500000 }: { price?: number } = {}) {
  const [override, edit] = useState<string | null>(null),
    [months, setMonths] = useState("12"),
    [rate, setRate] = useState("10"),
    [index, setPlan] = useState(1);
  const sale = override === null ? price : Number(override),
    plan = plans[index];
  const fee = plan.price * Math.ceil(+months / plan.months),
    other = Math.round(commission(sale, +rate, 0, 0, 0)),
    valid =
      sale > 0 &&
      rate !== "" &&
      +rate >= 0 &&
      +rate <= 100 &&
      +months >= 1 &&
      +months <= 120 &&
      Number.isInteger(+months);
  return (
    <section id="fees" className="sellerSplit">
      <div>
        <h2>How much could you keep?</h2>
        <p>Compare a listing subscription with a commission you choose.</p>
        <div className="fields">
          <label>
            Expected sale price ($)
            <input
              type="number"
              min="1"
              value={override ?? price}
              onChange={(e) => edit(e.target.value)}
            />
          </label>
          <label>
            Broker commission (%)
            <input
              type="number"
              min="0"
              max="100"
              step=".1"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
            />
          </label>
          <label>
            Listing period (months)
            <input
              type="number"
              min="1"
              max="120"
              value={months}
              onChange={(e) => setMonths(e.target.value)}
            />
          </label>
          <label>
            Dealovr plan
            <select value={index} onChange={(e) => setPlan(+e.target.value)}>
              {plans.map((p, i) => (
                <option key={p.name} value={i}>
                  {p.name} · ${p.price}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <div className="box soft">
        {valid ? (
          <>
            <h3>Illustrative difference in fees</h3>
            <strong className="bigNumber">{usd(other - fee)}</strong>
            <dl>
              <div>
                <dt>Broker commission</dt>
                <dd>{usd(other)}</dd>
              </div>
              <div>
                <dt>Listing fees with renewals</dt>
                <dd>{usd(fee)}</dd>
              </div>
            </dl>
          </>
        ) : (
          <p>
            Enter a positive price, 0–100% commission and 1–120 whole months.
          </p>
        )}
        <small>
          Different services. Brokerage terms vary. Legal, advisory, financing
          and closing fees are separate.
        </small>
        <a className="link" href="/valuation">
          See what my business is worth →
        </a>
      </div>
    </section>
  );
}
const timeline = [
  [
    "Get an estimate",
    "Start with your industry and annual owner earnings. Check the figure against your records.",
  ],
  [
    "Prepare a confidential listing",
    "Review your draft. Remove customer names, logos and details that identify the business.",
  ],
  [
    "Reach potential buyers",
    "Buyers discover listings by industry, location and price. An inquiry is the start of a conversation.",
  ],
  [
    "Review interested buyers",
    "Ask about experience and available capital. Agree on confidentiality before sharing records.",
  ],
  [
    "Review offers",
    "Compare price, payment terms and plans for your team. Discuss the transition period.",
  ],
  [
    "Complete due diligence and financing",
    "Prepare leases, contracts and financial statements for review. Allow buyers time to confirm financing.",
  ],
  [
    "Close and hand over",
    "Work with your attorney and accountant on the sale agreement and closing. Arrange introductions, training and the transfer of access.",
  ],
];
function Timeline({
  v,
  change,
}: {
  v: Form;
  change: (k: string, x: string) => void;
}) {
  const rate = rates[v.industry];
  const date = v.date && rate ? new Date(v.date + "T12:00:00Z") : null;
  if (date) date.setUTCDate(date.getUTCDate() - rate.days);
  return (
    <section id="timeline" className="sellerSplit">
      <div>
        <h2>How long will it take to sell my business?</h2>
        <p>
          Work backward from your goal using reported U.S. sales. Your location
          and price provide context only.
        </p>
        <Industry
          value={v.industry || ""}
          onChange={(x) => change("industry", x)}
        />
        <div className="fields">
          <Location value={v.state} onChange={(x) => change("state", x)} />
          <label>
            Estimated value ($)
            <input
              type="number"
              min="1"
              value={
                v.target ||
                Math.round(amount(v) * (rate?.multiple || +v.multiple)) ||
                ""
              }
              onChange={(e) => change("target", e.target.value)}
            />
          </label>
        </div>
        <label>
          Desired sale date
          <input
            type="date"
            value={v.date || ""}
            onChange={(e) => change("date", e.target.value)}
          />
        </label>
        {rate ? (
          <div className="quote">
            <b>
              {v.industry} · {months(rate.days)}
            </b>
            <p>
              Median time on market for {rate.sales} reported sales was{" "}
              {rate.days} days.{" "}
              <a className="link" href={rate.source}>
                BizBuySell, 2025 ↗
              </a>
            </p>
            {date && (
              <>
                Planning reference ·{" "}
                {date.toLocaleDateString("en-US", {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                  timeZone: "UTC",
                })}
                . This subtracts the historical median from your goal. Allow
                extra time for preparation and closing.
              </>
            )}
          </div>
        ) : (
          <small>
            Choose a category with a reported median for a planning reference.
          </small>
        )}
        <p>
          Listing preparation, first inquiries, qualified buyers, offers and
          closing each have their own timing. We don’t yet have Dealovr data for
          these milestones.
        </p>
      </div>
      <ol className="saleTimeline">
        {timeline.map(([t, d]) => (
          <li key={t}>
            <h3>{t}</h3>
            <p>{d}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
const faq = [
  [
    "What can I do for free?",
    "Estimate the price, create a draft and share a seven-day preview link with buyers.",
  ],
  [
    "Can I cancel?",
    "Manage renewal from the Plan tab in your dashboard. A canceled subscription runs through the end of the paid period.",
  ],
  [
    "How do buyers contact me?",
    "Buyers can message you from a published listing or a private preview link. Open Messages in the same browser to see their questions and offers.",
  ],
  [
    "Does the sale price affect my fee?",
    "No. Dealovr charges a flat listing fee and 0% sales commission.",
  ],
];
function Faq() {
  return (
    <section>
      <h2>Questions about selling</h2>
      {faq.map(([q, a]) => (
        <details key={q}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
      <a className="link" href={detailUrl(inventory[3])}>
        See a sample business listing →
      </a>
    </section>
  );
}
function defaultTitle(v: Form) {
  return (
    v.industry +
    " business" +
    (v.state && v.hide !== "yes" ? " in " + states[v.state] : "")
  );
}
export function draftFrom(v: Form): Form {
  const manual = v.priceMode === "manual";
  const sde = amount(v);
  const estimate = Math.round(
    (sde *
      Math.round((rates[v.industry]?.multiple || Number(v.multiple)) * 100)) /
      100,
  );
  const suggestedSummary = [
    v.industry + " business for sale",
    v.years && v.years + " years in operation",
    v.employees && v.employees + " employees",
  ]
    .filter(Boolean)
    .join(" · ");
  const suggestedFinancials =
    manual && !(sde > 0)
      ? ""
      : "Estimated annual owner earnings of " +
        usd(sde) +
        (Number(v.revenue)
          ? " on " + usd(+v.revenue) + " in annual sales"
          : "") +
        ".";
  // Regenerate untouched suggestions only when the owner revisits valuation.
  function keepEdit(current: string, previous: string, suggestion: string) {
    return current && current !== previous ? current : suggestion;
  }
  return {
    ...v,
    sde: sde > 0 ? String(sde) : "",
    status: "Draft",
    step: "1",
    price: manual
      ? v.price
      : keepEdit(v.price, v.suggestedPrice, String(estimate)),
    suggestedPrice: manual ? "" : String(estimate),
    title: v.title || defaultTitle(v),
    summary: keepEdit(v.summary, v.suggestedSummary, suggestedSummary),
    suggestedSummary,
    financials: keepEdit(
      v.financials,
      v.suggestedFinancials,
      suggestedFinancials,
    ),
    suggestedFinancials,
    training: v.training || v.transition || "",
  };
}
function PublicDraft({ v }: { v: Form }) {
  const { data } = useUser();
  const representative = inventory.find(
    (b) =>
      b.cat === v.industry ||
      b.sub === v.industry ||
      (v.industry === "Laundromats" && b.sub === "Laundry"),
  );
  return (
    <div className="box publicDraft">
      {data.photos.length ? (
        <div className="sellerPhotos">
          {data.photos.map((x, i) => (
            <img src={x} key={i} alt={"Listing photo " + (i + 1)} />
          ))}
        </div>
      ) : representative && v.example === "yes" ? (
        <>
          <img src={representative.photos[0]} alt={v.industry} />
          <small>Representative photo</small>
        </>
      ) : null}
      <div className="previewTop">
        <div>
          <small>
            {v.industry} ·{" "}
            {v.hide === "yes"
              ? "United States"
              : states[v.state] || "United States"}
          </small>
          <h2>{v.title}</h2>
        </div>
        {!data.photos.length && !(representative && v.example === "yes") && (
          <IndustryArt industry={v.industry} />
        )}
      </div>
      <strong>{usd(+v.price)}</strong>
      <details className="listingCopy">
        <summary>Listing details</summary>
        <p>{v.summary}</p>
        {v.description && <p>{v.description}</p>}
        <dl>
          {Object.entries({
            "Business model": v.model,
            "Financial overview": v.financials,
            Highlights: v.highlights,
            "Growth opportunities": v.growth,
            "Transition support": v.training,
          })
            .filter(([, x]) => x)
            .map(([k, x]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{x}</dd>
              </div>
            ))}
        </dl>
      </details>
    </div>
  );
}
function PriceTool({
  draft,
  onApply,
}: {
  draft: Form;
  onApply: (v: Form) => void;
}) {
  const [inputs, setInputs] = useState<Form>({
    ...draft,
    priceMode: "estimate",
  });
  return (
    <Estimate
      listing
      v={inputs}
      change={(key, value) => setInputs((old) => ({ ...old, [key]: value }))}
      proceed={() => {
        const result = draftFrom({ ...inputs, price: "" });
        onApply(result);
      }}
    />
  );
}
function Wizard() {
  const { data, ready, update, saveBeforeNavigation, set } = useUser(),
    v = data.draft;
  const heading = useRef<HTMLHeadingElement>(null);
  const completedThrough = useRef(0);
  const [uploading, setUploading] = useState(false),
    [photoError, setPhotoError] = useState("");
  // Step 4 was the standalone plan screen. Old drafts and Stripe returns still use it.
  const step = v.step === "4" ? 3 : Number(v.step) || 1;
  const [estimateOpen, setEstimateOpen] = useState(false);
  const choosing = step === 1 && !v.industry;
  const priceField = useRef<HTMLInputElement>(null);
  const billing = useBilling(ready && step === 5);
  const patch = (changes: Form) =>
    set((old) => ({ ...old, draft: { ...old.draft, ...changes } }));
  useEffect(() => {
    if (!ready) return;
    const locationUrl = new URL(location.href);
    const editing = locationUrl.searchParams.get("edit") === "1";
    if (editing) {
      locationUrl.searchParams.delete("edit");
      set((old) =>
        old.draft.title
          ? { ...old, draft: { ...old.draft, step: "2", status: "Draft" } }
          : old,
      );
    }
    const current = editing && v.title ? 2 : step;
    if (editing || !completedThrough.current) {
      completedThrough.current = current;
      history.replaceState(
        { ...history.state, listingStep: current, listingBase: current },
        "",
        locationUrl,
      );
    }
    const onHistory = (event: PopStateEvent) => {
      const previous = event.state?.listingStep;
      if (!Number.isInteger(previous) || previous < 1 || previous > 4) return;
      set((old) => {
        const current = Number(old.draft.step) || 1;
        // Editing an earlier form invalidates its saved forward steps.
        if (
          current === 5 ||
          previous > completedThrough.current ||
          previous === 4
        )
          return old;
        return { ...old, draft: { ...old.draft, step: String(previous) } };
      });
    };
    window.addEventListener("popstate", onHistory);
    return () => window.removeEventListener("popstate", onHistory);
  }, [ready, set, step, v.title]);
  useEffect(() => {
    if (!ready) return;
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [ready, step, choosing]);
  const change = (k: string, x: string) => {
    if (step <= 2) completedThrough.current = step;
    const changes: Form = { [k]: x };
    if (
      k === "industry" &&
      v.suggestedSummary &&
      v.summary === v.suggestedSummary
    ) {
      changes.summary = changes.suggestedSummary = x + " business for sale";
    }
    if (
      ["state", "industry", "hide"].includes(k) &&
      v.title === defaultTitle(v)
    )
      changes.title = defaultTitle({ ...v, ...changes });
    if (!v.step) changes.step = "1";
    patch(changes);
  };
  function next(n: number, changes: Form = {}) {
    setEstimateOpen(false);
    const base = history.state?.listingBase ?? step;
    if (n < step && n >= base && history.state?.listingStep === step) {
      history.go(n - step);
      return;
    }
    completedThrough.current = Math.max(n, completedThrough.current);
    if (n === step + 1 && n < 5) {
      history.pushState(
        { listingStep: n, listingBase: base },
        "",
        location.href,
      );
    } else {
      history.replaceState(
        { ...history.state, listingStep: n, listingBase: n },
        "",
        location.href,
      );
    }
    patch({ ...changes, step: String(n) });
  }
  async function upload(files: FileList | null) {
    if (!files?.length || uploading) return;
    setPhotoError("");
    setUploading(true);
    const urls = [...data.photos];
    let bytes = urls.reduce(
      (n, url) =>
        n +
        Math.floor((url.length - url.indexOf(",") - 1) * 0.75) -
        (url.endsWith("==") ? 2 : url.endsWith("=") ? 1 : 0),
      0,
    );
    try {
      for (const file of Array.from(files)) {
        if (
          !["image/jpeg", "image/webp", "image/png"].includes(file.type) ||
          file.size > 700000 ||
          urls.length >= 5 ||
          bytes + file.size > 2000000
        ) {
          setPhotoError(
            "Use up to 5 JPG, PNG or WebP photos under 700 KB each and 2 MB total.",
          );
          continue;
        }
        try {
          const reader = new FileReader();
          const url = await new Promise<string>((resolve, reject) => {
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = reader.onabort = reject;
            reader.readAsDataURL(file);
          });
          const img = new Image();
          img.src = url;
          await img.decode();
          if (
            !img.naturalWidth ||
            img.naturalWidth * img.naturalHeight > 30000000
          )
            throw Error();
          urls.push(url);
          bytes += file.size;
          track("photo_uploaded");
        } catch {
          setPhotoError(
            "Couldn’t open this photo. Try a JPG, PNG or WebP up to 30 megapixels.",
          );
        }
      }
      set((prev) => ({ ...prev, photos: urls }));
    } finally {
      setUploading(false);
    }
  }
  if (!ready) return <div>Restoring your draft…</div>;
  if (step === 5)
    return (
      <main className="wrap page narrow finished">
        <ShieldCheck size={44} className="green" />
        <h1>
          {billing.info?.active || v.paidPlan
            ? "Manage your listing"
            : "Your private draft is ready"}
        </h1>
        {billing.info?.active || v.paidPlan ? (
          <p>
            <a href="/dashboard/subscription" className="link">
              Check subscription →
            </a>
          </p>
        ) : (
          <p>Saved on this device. No charge or public listing.</p>
        )}
        <ContinueToPlan billing={billing} />
        <PublicationPanel billing={billing} />
        {billing.info && !billing.info.active && <ShareDraft draft={v} />}
        <a
          className={billing.info?.active ? "link" : "primary"}
          href="/dashboard/listings"
        >
          Manage my listing
        </a>
      </main>
    );

  return (
    <main className="wrap page narrow listingFlow" data-step={step}>
      <div
        className="wizardRail"
        role="group"
        aria-label={"Step " + step + " of 3"}
      >
        {["Business", "Photos & price", "Review"].map((x, i) => (
          <button
            type="button"
            disabled={i + 1 >= step || uploading}
            onClick={() => next(i + 1)}
            aria-current={i + 1 === step ? "step" : undefined}
            className={i + 1 <= step ? "done" : ""}
            key={x}
          >
            <i>{i + 1 < step ? <Check size={14} /> : i + 1}</i> {x}
          </button>
        ))}
      </div>
      <h1 className="stepTitle" tabIndex={-1} ref={heading}>
        {choosing ? (
          <>
            What’s your <em>industry?</em>
          </>
        ) : step === 1 ? (
          <>
            Tell us about <em>your business</em>
          </>
        ) : step === 2 ? (
          <>
            Photos &amp; <em>asking price</em>
          </>
        ) : (
          <>
            Review <em>your listing</em>
          </>
        )}
      </h1>
      <div className="wizardMeta">
        {step > 1 && (
          <button
            className="link"
            disabled={uploading}
            onClick={() => next(step - 1)}
          >
            <ArrowLeft size={16} />
            Back
          </button>
        )}
        <small>
          <LockKeyhole size={14} /> Private draft
          {step === 1 && ` · Plans from ${usd(plans[0].price)}/month`}
        </small>
        {step > 1 && (
          <button
            className="link pauseListing"
            onClick={() => {
              if (saveBeforeNavigation({ draft: v }))
                window.location.assign("/");
            }}
          >
            Save & exit
          </button>
        )}
      </div>
      <div className="sellerColumns">
        <div className="sellerQuestions">
          {choosing ? (
            <div className="industryStart">
              {(
                [
                  ["Restaurants", "Dining & takeout", Utensils],
                  ["Cleaning", "Residential & commercial", Sparkles],
                  ["Plumbing", "Service & installation", Wrench],
                  ["Landscaping", "Lawn & garden", Trees],
                ] as const
              ).map(([industry, detail, Icon]) => (
                <button
                  type="button"
                  key={industry}
                  onClick={() => change("industry", industry)}
                >
                  <Icon size={22} aria-hidden="true" />
                  <span>
                    <b>{industry}</b>
                    <small>{detail}</small>
                  </span>
                  <ArrowRight size={17} aria-hidden="true" />
                </button>
              ))}
              <Industry value="" onChange={(x) => change("industry", x)} />
            </div>
          ) : step === 1 ? (
            <form
              className="listingBasics"
              onSubmit={(e) => {
                e.preventDefault();
                if (!v.summary?.trim()) return;
                track("listing_draft_started");
                next(2, { title: v.title || defaultTitle(v), status: "Draft" });
              }}
            >
              <Industry
                value={v.industry}
                onChange={(x) => change("industry", x)}
              />
              <Location value={v.state} onChange={(x) => change("state", x)} />
              {v.state && (
                <label className="check">
                  <input
                    type="checkbox"
                    checked={v.hide === "yes"}
                    onChange={(e) =>
                      change("hide", e.target.checked ? "yes" : "")
                    }
                  />
                  Hide state in the location and default title
                </label>
              )}
              <label>
                Short summary
                <textarea
                  required
                  rows={3}
                  placeholder="What do you sell, and who buys it?"
                  name="summary"
                  maxLength={1000}
                  value={v.summary || ""}
                  onChange={(e) => {
                    e.target.setCustomValidity(
                      e.target.value.trim() ? "" : "Add a short summary.",
                    );
                    change("summary", e.target.value);
                  }}
                />
              </label>
              <div className="listingFooter">
                <button className="primary nextStep">
                  Photos &amp; price <ArrowRight size={17} />
                </button>
              </div>
            </form>
          ) : step === 2 ? (
            <>
              {estimateOpen && (
                <PriceTool
                  draft={v}
                  onApply={(values) => {
                    patch({ ...values, step: "2" });
                    setEstimateOpen(false);
                    requestAnimationFrame(() => priceField.current?.focus());
                  }}
                />
              )}
              <form
                className="listingBasics"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (uploading || estimateOpen) return;
                  track("listing_draft_completed");
                  track("listing_previewed");
                  track("pricing_viewed");
                  next(3);
                }}
              >
                <details className="uploadOptions" open>
                  <summary>
                    <ImagePlus size={17} /> Add photos ({data.photos.length}/5)
                  </summary>
                  <label>
                    Choose photos you own
                    <input
                      type="file"
                      disabled={uploading}
                      multiple
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => {
                        void upload(e.target.files);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  <small>
                    Up to 5 photos, 700 KB each and 2 MB total. The first is
                    your cover.
                  </small>
                  {data.photos.map((src, i) => (
                    <div className="actions photoControls" key={i}>
                      <img src={src} width={90} alt={"Photo " + (i + 1)} />
                      {i > 0 && (
                        <button
                          type="button"
                          disabled={uploading}
                          onClick={() =>
                            update({
                              photos: [
                                src,
                                ...data.photos.filter((_, n) => n !== i),
                              ],
                            })
                          }
                        >
                          Make cover
                        </button>
                      )}
                      {i > 1 && (
                        <button
                          type="button"
                          disabled={uploading}
                          onClick={() => {
                            const photos = [...data.photos];
                            photos.splice(i, 1);
                            photos.splice(i - 1, 0, src);
                            update({ photos });
                          }}
                        >
                          Move earlier
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={uploading}
                        onClick={() =>
                          update({
                            photos: data.photos.filter((_, n) => n !== i),
                          })
                        }
                      >
                        <Trash2 size={16} />
                        Remove
                      </button>
                    </div>
                  ))}
                  {!data.photos.length &&
                    inventory.some(
                      (b) =>
                        b.cat === v.industry ||
                        b.sub === v.industry ||
                        v.industry === "Laundromats",
                    ) && (
                      <label className="check">
                        <input
                          type="checkbox"
                          checked={v.example === "yes"}
                          onChange={(e) =>
                            change("example", e.target.checked ? "yes" : "")
                          }
                        />
                        Show a representative photo in this preview only
                      </label>
                    )}
                </details>
                {uploading && <p role="status">Checking photos…</p>}
                {photoError && <p role="alert">{photoError}</p>}

                <label>
                  Asking price ($)
                  <input
                    ref={priceField}
                    required
                    type="number"
                    min={1}
                    max={99999999999}
                    inputMode="numeric"
                    onPaste={(e) => {
                      const parsed = readDollars(e);
                      if (parsed !== undefined) change("price", parsed);
                    }}
                    value={v.price || ""}
                    onChange={(e) => change("price", e.target.value)}
                  />
                </label>
                <button
                  type="button"
                  className="link"
                  aria-expanded={estimateOpen}
                  onClick={() => {
                    setEstimateOpen(!estimateOpen);
                    if (!estimateOpen)
                      requestAnimationFrame(() =>
                        document
                          .querySelector(".sellerQuestions .estimate")
                          ?.scrollIntoView({ block: "start" }),
                      );
                  }}
                >
                  {estimateOpen ? "Close calculator" : "Estimate my price"}
                </button>

                {v.suggestedPrice && v.price !== v.suggestedPrice && (
                  <button
                    className="resetPrice link"
                    type="button"
                    onClick={() => change("price", v.suggestedPrice)}
                  >
                    Use estimate of {usd(+v.suggestedPrice)}
                  </button>
                )}
                <label>
                  Confidential title
                  <input
                    required
                    maxLength={100}
                    pattern=".*\S.*"
                    placeholder="Leave out identifying details"
                    value={v.title || ""}
                    onChange={(e) => change("title", e.target.value)}
                  />
                </label>
                <details className="extraFields">
                  <summary>Business details and financials (optional)</summary>
                  {Object.entries({
                    description: "What does your business do?",
                    model: "How does it earn money?",
                    financials: "Financial overview",
                    highlights: "What makes it stand out?",
                    growth: "Growth opportunities",
                    training: "Training and transition",
                  }).map(([k, label]) => (
                    <label key={k}>
                      {label}
                      <textarea
                        value={v[k] || ""}
                        maxLength={3000}
                        placeholder={
                          (
                            {
                              description:
                                "Describe your services and a typical week.",
                              model: "How do customers pay and how often?",
                              highlights:
                                "Include only facts you can document.",
                              growth: "What could the next owner test?",
                              training:
                                "How long could you help the new owner?",
                            } as Form
                          )[k]
                        }
                        onChange={(e) => change(k, e.target.value)}
                      />
                    </label>
                  ))}
                </details>
                <details>
                  <summary>What matters to you in a buyer?</summary>
                  <Legacy v={v} change={change} />
                </details>
                <div className="listingFooter">
                  <button
                    className="primary nextStep"
                    disabled={uploading || estimateOpen}
                  >
                    Preview listing <ArrowRight size={17} />
                  </button>
                </div>
              </form>
            </>
          ) : (
            <>
              <CheckoutStep complete={() => next(5, { status: "In review" })} />
              <small className="privacyCheck">
                Only publish details you’re ready to share.
              </small>
              <details className="shareOption">
                <summary>Share a preview for free</summary>
                <ShareDraft draft={v} />
              </details>
            </>
          )}
        </div>
        <aside className="sellerSide">
          {step === 3 ? (
            <>
              <PublicDraft v={v} />
              <button type="button" className="link" onClick={() => next(2)}>
                Edit listing
              </button>
            </>
          ) : (
            <section className="sellerTerms">
              <h2>What to expect</h2>
              <dl>
                <div>
                  <dt>Private draft</dt>
                  <dd>Free</dd>
                </div>
                <div>
                  <dt>One listing</dt>
                  <dd>From {usd(plans[0].price)}/month</dd>
                </div>
                <div>
                  <dt>Sales commission</dt>
                  <dd>0%</dd>
                </div>
              </dl>
              <small>
                You choose when to publish. Buyer alerts go to your checkout
                email.
              </small>
            </section>
          )}
          <details className="sellerBenchmarks">
            <summary>Reach &amp; industry data</summary>
            <Expectations industry={v.industry} />
          </details>
        </aside>
      </div>
    </main>
  );
}
function SellerStart({
  name = "",
  mini = false,
  valuation = false,
}: {
  name?: string;
  mini?: boolean;
  valuation?: boolean;
}) {
  const { data, saveBeforeNavigation, ready } = useUser();
  const [v, set] = useState<Form>({
    industry:
      Object.keys(rates).find(
        (x) => slug(x) === name.replace(/-business$/, ""),
      ) || "",
  });
  function change(k: string, x: string) {
    set((prev) => ({ ...prev, [k]: x }));
  }
  function proceed() {
    if (
      data.draft.step &&
      !confirm(
        "Replace your saved draft and photos with this new draft? Cancel to keep your existing listing.",
      )
    )
      return;
    if (!ready || !saveBeforeNavigation({ draft: draftFrom(v), photos: [] }))
      return;
    track("listing_draft_started");
    window.location.assign("/create-listing");
  }
  const price =
    Math.round(amount(v) * (rates[v.industry]?.multiple || +v.multiple)) ||
    500000;
  return (
    <>
      <div className="sellerStart guidedSeller" id="estimate">
        <div className="wrap sellerSplit">
          <div className="sellerCopy">
            <h1>
              {valuation ? (
                <>
                  What could your business <em>sell for?</em>
                </>
              ) : (
                <>
                  Find the <em>next owner.</em>
                </>
              )}
            </h1>
            <p>
              Start a free, private draft. Publish from {usd(plans[0].price)}
              /month with 0% sales commission.
            </p>
            {ready && data.draft.step && (
              <a className="link" href="/create-listing">
                Resume my draft →
              </a>
            )}
            <a
              className="link"
              href={valuation ? "#sde-method" : "#selling-steps"}
            >
              {valuation ? "Calculate owner earnings ↓" : "How selling works ↓"}
            </a>
          </div>
          <div className="box">
            <Estimate v={v} change={change} proceed={proceed} mini={mini} />
          </div>
        </div>
      </div>
      <div className="wrap">
        {valuation && (
          <section id="sde-method" className="sdeMethod">
            <div>
              <h2>How to calculate seller’s discretionary earnings</h2>
              <p>
                Start with annual profit before tax. Add back one working
                owner’s pay if it was deducted, along with interest,
                depreciation and amortization. Check each adjustment against the
                income statement and count each expense once.
              </p>
              <p>
                For example, $90,000 in pretax profit plus $60,000 in owner pay
                and $10,000 in interest and depreciation gives $160,000 in SDE.
                If the buyer will hire a manager, budget for that role
                separately.
              </p>
            </div>
            <div>
              <h3>What would $160,000 in SDE mean?</h3>
              {["Cleaning", "HVAC", "Laundromats"].map((x) => (
                <a key={x} className="between link" href={industryPath(x)}>
                  {x} · {pct(rates[x].multiple)}{" "}
                  <b>{usd(160000 * rates[x].multiple)} →</b>
                </a>
              ))}
              <small>Illustrative estimates using 2025 US averages.</small>
              <a className="link" href="/industries">
                Compare all industry multiples →
              </a>
            </div>
          </section>
        )}
        <Steps seller />
        <details>
          <summary>Plan your timeline and handover</summary>
          <Timeline v={v} change={change} />
          <Legacy v={v} change={change} />
        </details>
        <Savings price={price} />
        <Pricing industry={v.industry} />
        <LenderDirectory />
        <Faq />
        <a href="#estimate" className="primary">
          Get my free valuation
        </a>
      </div>
    </>
  );
}
export const lenders = [
  [
    "OakStar Bank",
    "Business acquisitions and ownership transitions",
    "https://www.oakstarbank.com/business/business-home",
  ],
  [
    "Live Oak Bank",
    "Buying an existing business",
    "https://www.liveoak.bank/business-loans/acquisition-loans/",
  ],
  [
    "Byline Bank",
    "Acquisitions by self-funded searchers",
    "https://www.bylinebank.com/small-business-capital/search-acquisition/",
  ],
  [
    "Ameris Bank",
    "SBA loans for business purchases",
    "https://www.amerisbank.com/commercial/loans/business-acquisition-loans",
  ],
];

export function LenderDirectory() {
  return (
    <section className="lenderIndex" aria-labelledby="bank-title">
      <h2 id="bank-title">Acquisition financing</h2>
      <div className="bankLinks">
        {lenders.map(([name, product, url]) => (
          <a key={name} href={url} target="_blank" rel="noreferrer">
            <b>{name} ↗</b>
            <span>{product}</span>
          </a>
        ))}
      </div>
      <small>Independent lenders · No affiliation with Dealovr.</small>
    </section>
  );
}

export function Seller({ route, name }: { route: string; name: string }) {
  if (route === "create-listing") return <Wizard />;
  if (route === "pricing")
    return (
      <main className="wrap page pricingShell">
        <h1 className="pricingTitle">
          One listing. <em>Zero commission.</em>
        </h1>
        <p>Start for free. Choose a plan when your listing is ready.</p>
        <Pricing />
        <details>
          <summary>Compare costs with a broker</summary>
          <Savings />
        </details>
        <Faq />
      </main>
    );
  return (
    <main>
      <SellerStart name={name} valuation={route === "valuation"} />
    </main>
  );
}
