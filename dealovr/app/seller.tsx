"use client";
import { ShareDraft } from "./sharing";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowDown,
  WandSparkles,
  Check,
  LockKeyhole,
  ImagePlus,
  Trash2,
  ArrowLeft,
  ShieldCheck,
} from "lucide-react";
import {
  states,
  industries,
  slug,
  usd,
  inventory,
  detailUrl,
} from "../core/data";
import { rates } from "../core/market";
import { commission } from "../shared/firmadeal-model";
import { useUser, Form } from "./state";
import { Steps, IndustryArt } from "./steps";
import { track } from "./analytics";
import "./seller.css";

const plans = [
  {
    name: "Monthly",
    price: 79,
    months: 1,
    detail:
      "Confidential listing, photo gallery, direct inquiries and listing views.",
  },
  {
    name: "Annual",
    price: 399,
    months: 12,
    detail:
      "Monthly features plus priority placement, buyer matching, saved inquiries, reporting and a document room.",
  },
  {
    name: "Premium Annual",
    price: 799,
    months: 12,
    detail:
      "Annual features plus featured placement, buyer discovery, a detailed profile, valuation report and priority support.",
  },
];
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
      <h3>Find someone to carry your business forward.</h3>
      <p>
        What should stay in place after the sale? Keep these preferences private
        as you evaluate buyers.
      </p>
      <div className="fields">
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
      <small>
        No live buyers in this preview. Compare buyer preferences in your
        dashboard before you share sensitive details.
      </small>
    </div>
  );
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
  const [started, start] = useState(false),
    [invalid, setInvalid] = useState(false),
    [result, show] = useState(false);
  const rate = rates[v.industry],
    sde = amount(v),
    multiple = rate?.multiple || Number(v.multiple || 0);
  const estimate = Math.round((sde * Math.round(multiple * 100)) / 100);
  const valid =
    !!v.industry && sde > 0 && multiple > 0 && multiple <= 100 && estimate > 0;
  const more = useRef<HTMLDetailsElement>(null);
  const quote = useRef<HTMLDivElement>(null);
  const basis = v.basis || "SDE";
  function input(k: string, l: string, required = false, min = 0) {
    return (
      <label key={k}>
        {l}
        <input
          type="number"
          inputMode={k === "sde" ? "numeric" : undefined}
          onPaste={
            k === "sde"
              ? (e) => {
                  const value = e.clipboardData.getData("text").trim();
                  if (/^\$?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.00)?$/.test(value)) {
                    e.preventDefault();
                    if (!started) {
                      start(true);
                      track("valuation_started");
                    }
                    change(k, value.replace(/[$,]/g, "").split(".")[0]);
                  }
                }
              : undefined
          }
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
          placeholder={k === "sde" ? "e.g. 180,000" : "0"}
          onChange={(e) => change(k, e.target.value)}
        />
      </label>
    );
  }
  return (
    <form
      className="estimate"
      id={mini ? "owner-calculator" : undefined}
      onChange={() => {
        if (!started) {
          start(true);
          track("valuation_started");
        }
      }}
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) {
          setInvalid(true);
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
      <Industry
        value={v.industry || ""}
        onChange={(x) => change("industry", x)}
      />
      {(!mini || help) && (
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
      {basis === "SDE" ? (
        input("sde", "Annual owner earnings ($)", true, 1)
      ) : (
        <>
          <p>
            Include expenses already deducted from your starting figure. Count
            each expense once, for one working owner.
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
                input(k, l, k === "income", k === "income" ? -999999999 : 0),
              )}
          </div>
          <b>Estimated owner earnings · {usd(sde)}</b>
        </>
      )}
      {mini ? (
        <>
          {" "}
          {!help && (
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
        </>
      ) : (
        <small>
          Owner earnings (SDE) include one owner’s pay and benefits, plus profit
          before tax, interest, depreciation and amortization.
        </small>
      )}
      {v.industry && !rate && (
        <>
          <p>
            No verified 2025 benchmark for this category. Enter your own
            multiple to model a scenario.
          </p>
          {input("multiple", "Illustrative earnings multiple", true, 0.01)}
        </>
      )}
      {(!mini || result) && (
        <details ref={more}>
          <summary>Optional details</summary>
          <div className="fields">
            <Location value={v.state} onChange={(x) => change("state", x)} />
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
          <div className="valuationBar">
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
            <span>{rate ? "Average cash flow multiple" : "Your multiple"}</span>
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
          {result && !mini && (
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
        {result && valid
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
            : "Demo · No sign-up or credit card"}
        </small>
      )}
      {result && valid && (
        <>
          <button
            type="button"
            className="refine link"
            onClick={() => {
              track("valuation_refined");
              if (more.current) {
                more.current.open = true;
                more.current.scrollIntoView({ block: "center" });
              }
            }}
          >
            Refine my valuation
          </button>
          <details open={!mini}>
            <summary>How is this calculated?</summary>
            <p>
              {rate
                ? "Annual owner earnings multiplied by the average cash flow multiple for reported sales. One average gives a single estimate. The median time on market describes past listings, not your closing date."
                : "This is your own assumption applied to annual owner earnings."}{" "}
              This estimate excludes debt, excess cash and separate property.
            </p>
          </details>
          <details>
            <summary>What could change the price?</summary>
            <p>
              Repeat customers and a capable team may support a higher price.
              Reliance on one customer or on you can reduce it. Prepare three
              years of records and document how the team works.
            </p>
          </details>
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
    "Do I pay before creating a listing?",
    "No. The estimate and draft are free. The checkout here is a simulation.",
  ],
  [
    "Do I pay a success commission?",
    "No. Dealovr’s listing price is independent of the sale price.",
  ],
  [
    "Can I cancel?",
    "The demo never bills you. The proposed plans renew each month or year until canceled before renewal.",
  ],
  [
    "What happens when I sell?",
    "Mark the listing as sold in your dashboard. This demo has no active billing.",
  ],
  [
    "Can I keep my business confidential?",
    "Use a general title and representative photos. Keep identifying details out of the public copy and inspect the preview.",
  ],
  [
    "Can I change my asking price?",
    "Yes. Edit the price in your listing draft and review the updated preview.",
  ],
  [
    "Can I speak directly with buyers?",
    "The preview lets you test local conversations. Messages do not reach real buyers.",
  ],
];
function Pricing({
  choose,
  selected,
}: {
  choose?: (x: string) => void;
  selected?: string;
}) {
  if (choose)
    return (
      <section className="selectPlan">
        <p>Choose a demo plan. There’s no charge or success commission.</p>
        {plans.map((p) => (
          <button
            type="button"
            className="planOption"
            key={p.name}
            aria-label={"Choose " + p.name}
            aria-pressed={p.name === selected}
            onClick={() => choose(p.name)}
          >
            <span className="choiceMark">
              {selected === p.name && <Check size={14} />}
            </span>
            <span>
              <span className="between">
                <b>{p.name}</b>
                <b>
                  {usd(p.price)} / {p.months === 1 ? "month" : "year"}
                </b>
              </span>
              <small>{p.detail}</small>
            </span>
          </button>
        ))}
        <small>
          Plans would renew each billing period until canceled. The demo has no
          active billing.
        </small>
      </section>
    );
  return (
    <section id="plans">
      <h2>One listing. No success commission.</h2>
      <p>
        Buying, valuing and drafting are free. Choose a plan only when you’re
        ready to list.
      </p>
      <div className="plans">
        {plans.map((p) => (
          <div className="box" key={p.name}>
            <h3>{p.name}</h3>
            <div>
              <strong>{usd(p.price)}</strong> /{" "}
              {p.months === 1 ? "month" : "year"}
            </div>
            <small>
              {p.months === 1
                ? "Billed monthly"
                : "$" +
                  (p.price / 12).toFixed(2) +
                  " per month, billed annually"}
            </small>
            <p>{p.detail}</p>
          </div>
        ))}
      </div>
      <p>
        Proposed plans renew for the same term unless canceled before renewal.
        Your listing runs through the paid term. Preview features are simulated.
        No live billing, buyer network or publication.
      </p>
      <a href="/create-listing" className="primary">
        Create my free listing draft <ArrowRight size={17} />
      </a>
      <details>
        <summary>Compare plans</summary>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Per listing</th>
                {plans.map((p) => (
                  <th key={p.name}>{p.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                ["Listing term", "1 month", "1 year", "1 year"],
                ["Visibility", "Standard", "Priority", "Featured"],
                ["Matching & documents", "—", "Included", "Included"],
                ["Priority support", "—", "—", "Included"],
                ["Success fee", "$0", "$0", "$0"],
              ].map((row) => (
                <tr key={row[0]}>
                  {row.map((x, i) => (
                    <td key={i}>{x}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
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
function draftFrom(v: Form): Form {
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
    "Estimated annual owner earnings of " +
    usd(sde) +
    (Number(v.revenue) ? " on " + usd(+v.revenue) + " in annual sales" : "") +
    ".";
  // Regenerate untouched suggestions only when the owner revisits valuation.
  function keepEdit(current: string, previous: string, suggestion: string) {
    return current && current !== previous ? current : suggestion;
  }
  return {
    ...v,
    sde: String(sde),
    status: "Draft",
    step: "2",
    price: keepEdit(v.price, v.suggestedPrice, String(estimate)),
    suggestedPrice: String(estimate),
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
      <small>Buyer preview · Demo</small>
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
      <h2>{v.title}</h2>
      <p>
        {v.industry} ·{" "}
        {v.hide === "yes"
          ? "United States"
          : states[v.state] || "United States"}
      </p>
      <strong>{usd(+v.price)}</strong>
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
    </div>
  );
}
function Wizard() {
  const { data, ready, update, notify } = useUser(),
    v = data.draft;
  const [editing, edit] = useState(false);
  useEffect(() => {
    if (location.search.includes("edit=1")) edit(true);
  }, []);
  const step = editing && v.step ? 2 : Number(v.step) || 1;
  const patch = (changes: Form) => update({ draft: { ...v, ...changes } });
  const change = (k: string, x: string) => {
    const changes: Form = { [k]: x };
    if (
      ["state", "industry", "hide"].includes(k) &&
      v.title === defaultTitle(v)
    )
      changes.title = defaultTitle({ ...v, ...changes });
    patch(changes);
  };
  function next(n: number, changes: Form = {}) {
    if (editing) window.history.replaceState(null, "", "/create-listing");
    edit(false);
    patch({ ...changes, step: String(n) });
    window.scrollTo(0, 0);
  }
  async function upload(files: FileList | null) {
    if (!files) return;
    const urls = [...data.photos];
    for (const file of Array.from(files)) {
      if (
        !["image/jpeg", "image/webp", "image/png"].includes(file.type) ||
        file.size > 700000 ||
        urls.length >= 5 ||
        urls.join("").length + file.size * 1.4 > 3000000
      ) {
        notify(
          "Use up to 5 JPG, PNG or WebP photos under 700 KB each and 2 MB total.",
        );
        continue;
      }
      const reader = new FileReader();
      const url = await new Promise<string>((resolve) => {
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => resolve("");
        reader.readAsDataURL(file);
      });
      if (url) {
        urls.push(url);
        track("photo_uploaded");
      }
    }
    update({ photos: urls });
  }
  if (!ready) return <div>Restoring your draft…</div>;
  if (step === 5)
    return (
      <main className="wrap page narrow finished">
        <ShieldCheck size={44} className="green" />
        <h1>Your demo listing is ready</h1>
        <p>Saved on this device. No charge or public listing.</p>
        <ShareDraft draft={v} />
        <a className="primary" href="/dashboard/listings">
          Manage my listing
        </a>
      </main>
    );
  const plan = plans.find((p) => p.name === v.plan);
  return (
    <main className="wrap page narrow listingFlow">
      <div className="wizardRail">
        {["Valuation", "Listing", "Preview", "Plan"].map((x, i) => (
          <button
            type="button"
            disabled={i + 1 >= step}
            onClick={() => next(i + 1)}
            aria-current={i + 1 === step ? "step" : undefined}
            className={i + 1 <= step ? "done" : ""}
            key={x}
          >
            <i>{i + 1 < step ? <Check size={14} /> : i + 1}</i> {x}
          </button>
        ))}
      </div>
      <h1>
        {
          [
            "Value your business",
            "Check your listing",
            "What buyers will see",
            "Choose a plan",
          ][step - 1]
        }
      </h1>
      <div className="wizardMeta">
        {step > 1 && (
          <button className="link" onClick={() => next(step - 1)}>
            <ArrowLeft size={16} />
            Back
          </button>
        )}
        <small>
          <LockKeyhole size={14} />
          Private · Saved on this device
        </small>
      </div>
      {step === 2 ? (
        <p className="draftHint">
          We filled this in from your estimate. Edit any field or continue.
        </p>
      ) : (
        step === 1 && (
          <p>Start with sample figures. You can edit the price later.</p>
        )
      )}
      {step === 1 && (
        <>
          <Estimate
            v={v}
            change={change}
            listing
            proceed={() => {
              track("listing_draft_started");
              next(2, draftFrom(v));
            }}
          />
          <Savings
            price={
              amount(v) * (rates[v.industry]?.multiple || +v.multiple) || 500000
            }
          />
        </>
      )}
      {step === 2 && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            track("listing_draft_completed");
            track("listing_previewed");
            next(3);
          }}
        >
          <label>
            Confidential title
            <input
              required
              maxLength={100}
              pattern=".*\S.*"
              value={v.title || ""}
              onChange={(e) => change("title", e.target.value)}
            />
          </label>
          <div className="fields">
            <label>
              Asking price ($)
              <input
                required
                type="number"
                min={1}
                value={v.price || ""}
                onChange={(e) => change("price", e.target.value)}
              />
            </label>
            <Location value={v.state} onChange={(x) => change("state", x)} />
          </div>
          <label>
            Short summary
            <input
              required
              pattern=".*\S.*"
              maxLength={1000}
              value={v.summary || ""}
              onChange={(e) => change("summary", e.target.value)}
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
                  placeholder={
                    (
                      {
                        description:
                          "Describe your services and a typical week.",
                        model: "How do customers pay and how often?",
                        highlights: "Include only facts you can document.",
                        growth: "What could the next owner test?",
                        training: "How long could you help the new owner?",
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
          <button className="primary nextStep">
            Preview listing <ArrowRight size={17} />
          </button>
        </form>
      )}
      {step === 3 && (
        <>
          <details className="uploadOptions">
            <summary>
              <ImagePlus size={17} /> Add photos (optional)
            </summary>
            <label>
              Choose sample photos
              <input
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  void upload(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
            <small>
              Up to 5 photos, under 700 KB each and 2 MB total. The first is
              your cover.
            </small>
            {data.photos.map((src, i) => (
              <div className="actions photoControls" key={i}>
                <img src={src} width={90} alt={"Photo " + (i + 1)} />
                {i > 0 && (
                  <button
                    onClick={() =>
                      update({
                        photos: [src, ...data.photos.filter((_, n) => n !== i)],
                      })
                    }
                  >
                    Make cover
                  </button>
                )}
                {i > 1 && (
                  <button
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
                  onClick={() =>
                    update({ photos: data.photos.filter((_, n) => n !== i) })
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
                  Use a representative photo
                </label>
              )}
          </details>
          <label className="check">
            <input
              type="checkbox"
              checked={v.hide === "yes"}
              onChange={(e) => change("hide", e.target.checked ? "yes" : "")}
            />
            Hide state in location and default title
          </label>
          <small>
            Check your text and photos for identifying details. Use samples
            only.
          </small>
          <PublicDraft v={v} />
          <button
            className="primary nextStep"
            onClick={() => {
              track("pricing_viewed");
              next(4);
            }}
          >
            Choose a plan <ArrowRight size={17} />
          </button>
          <details className="shareOption">
            <summary>Share a preview for free</summary>
            <ShareDraft draft={v} />
          </details>
        </>
      )}
      {step === 4 && (
        <>
          <details>
            <summary>Review your listing</summary>
            <PublicDraft v={v} />
          </details>
          <Pricing
            selected={v.plan}
            choose={(x) => {
              change("plan", x);
              if (!v.plan) track("checkout_started");
              setTimeout(
                () =>
                  document
                    .getElementById("pay")
                    ?.scrollIntoView({ block: "nearest" }),
                50,
              );
            }}
          />
          {plan && (
            <div id="pay" className="box soft">
              <h2>Ready to submit?</h2>
              <p>
                {plan.name} · {usd(plan.price)} per{" "}
                {plan.months === 1 ? "month" : "year"}. No charge, renewal or
                public listing.
              </p>
              <button
                className="primary"
                onClick={() => {
                  track("checkout_completed");
                  track("demo_listing_submitted");
                  next(5, { status: "In review" });
                }}
              >
                Submit demo listing <ArrowRight size={17} />
              </button>
            </div>
          )}
        </>
      )}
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
        "Replace your saved demo listing and photos with this new draft? Cancel to keep your existing listing.",
      )
    )
      return;
    if (!ready || !saveBeforeNavigation({ draft: draftFrom(v), photos: [] }))
      return;
    track("listing_draft_started");
    window.location.assign("/create-listing");
  }
  if (mini) {
    const example = !v.industry;
    const industry = v.industry || "Cleaning";
    const rate = rates[industry];
    return (
      <section
        className="sellerStart ownerHome"
        id="estimate"
        aria-labelledby="owner-title"
      >
        <div className="wrap sellerSplit">
          <div className="sellerCopy">
            <div className="ownerIntro">
              {" "}
              <a href="#owner-calculator" aria-current="true">
                Sell a business
              </a>
              <a href="#browse">
                Buy a business <ArrowDown size={14} />
              </a>
            </div>
            <h1 id="owner-title">
              What’s your
              <br />
              <span>business worth?</span>
            </h1>
            <p>
              See your estimated price and typical time on the market. Sell with
              0% commission.
            </p>
            {rate && (
              <div className="sectorExample">
                <IndustryArt industry={industry} />
                <div>
                  <b>
                    {example ? "Example · " : ""}
                    {industry}
                  </b>
                  <div className="sectorFigures">
                    <div>
                      <strong>{pct(rate.multiple)}</strong>
                      <small>Avg. multiple</small>
                    </div>
                    <div>
                      <strong>~{months(rate.days)}</strong>
                      <small>Time on market</small>
                    </div>
                  </div>
                  <a
                    className="link"
                    href={rate.source}
                    target="_blank"
                    rel="noreferrer"
                  >
                    BizBuySell ↗
                  </a>{" "}
                  · {rate.sales} U.S. sales in 2025
                </div>
              </div>
            )}
          </div>
          <div className="box">
            {data.draft.step && (
              <a
                className="resumeDraft link"
                href={
                  data.draft.step === "5"
                    ? "/dashboard/listings"
                    : "/create-listing"
                }
              >
                {data.draft.step === "5"
                  ? "Manage my listing"
                  : "Resume my draft"}{" "}
                <ArrowRight size={16} />
              </a>
            )}
            <div className="between formTop">
              <h2>Free valuation</h2>
              <button
                type="button"
                className="line link"
                onClick={() => {
                  set({ industry: "Cleaning", sde: "180000" });
                  track("valuation_started");
                  document
                    .querySelector<HTMLSelectElement>(
                      "#owner-calculator select",
                    )
                    ?.focus();
                }}
              >
                <WandSparkles size={15} /> Try an example
              </button>
            </div>
            <Estimate v={v} change={change} proceed={proceed} mini />
          </div>
        </div>
      </section>
    );
  }
  const price =
    Math.round(amount(v) * (rates[v.industry]?.multiple || +v.multiple)) ||
    500000;
  return (
    <>
      <div className="sellerStart" id="estimate">
        <div className="wrap sellerSplit">
          <div className="sellerCopy">
            {valuation ? (
              <h1>
                What could your business <span>sell for?</span>
              </h1>
            ) : (
              <h1>
                You’ve built a business.
                <br />
                <span>Let’s find its next owner.</span>
              </h1>
            )}
            <p>
              Get a free estimate, check your draft and start talking to buyers.
              Pay no sales commission.
            </p>
            <div className="actions">
              {["Free valuation", "No credit card", "No sign-up"].map((t) => (
                <b className="line" key={t}>
                  <Check size={17} />
                  {t}
                </b>
              ))}
            </div>
            <a className="link" href="#selling-steps">
              See how selling works ↓
            </a>
            <div className="line muted">
              <LockKeyhole size={15} />
              Your estimate stays in this browser.
            </div>
          </div>
          <div className="box">
            <h2>Get your free valuation</h2>
            <Estimate v={v} change={change} proceed={proceed} mini={mini} />
          </div>
        </div>
      </div>
      <div className="wrap">
        <Steps seller />
        <details>
          <summary>Plan your timeline and handover</summary>
          <Timeline v={v} change={change} />
          <Legacy v={v} change={change} />
        </details>
        <Savings price={price} />
        <Pricing />
        <LenderDirectory />
        <Faq />
        <a href="#estimate" className="primary">
          Get my free valuation
        </a>
      </div>
    </>
  );
}
const lenders = [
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

export function OwnerValuation() {
  return <SellerStart mini />;
}
export function Seller({ route, name }: { route: string; name: string }) {
  if (route === "create-listing") return <Wizard />;
  if (route === "pricing")
    return (
      <main className="wrap page">
        <h1>Listing plans</h1>
        <Pricing />
        <Savings />
        <Faq />
      </main>
    );
  return (
    <main>
      <SellerStart name={name} valuation={route === "valuation"} />
    </main>
  );
}
