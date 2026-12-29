"use client";

import { useId, useState } from "react";
import { Check } from "lucide-react";
import {
  bounded, buyerDefaults, buyerModel, industries,
  MARKET_PERIOD, multiple, REPORT_URL, SDE_URL, sellerValue, usd,
} from "./market-data";
import s from "./market-us.module.css";

const sellerBullets = [
  "Get sale-ready in 90 days: financials, documents and a transition plan.",
  "Build a defensible asking price from documented owner earnings.",
  "Find and screen buyers for funding, experience and fit.",
];
const buyerBullets = [
  "Set a purchase-price ceiling the business can actually support.",
  "Compare bank and seller financing before making an offer.",
  "Know what could be left after loan payments, even if earnings fall.",
];

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className={s.usBenefits}>
      {items.map((item) => (
        <li key={item}><Check size={18} aria-hidden="true" /><span>{item}</span></li>
      ))}
    </ul>
  );
}

export function BuyerBullets() {
  return <Bullets items={buyerBullets} />;
}

export function SellerBullets() {
  return <Bullets items={sellerBullets} />;
}

type Industry = (typeof industries)[number];
type Metric = "price" | "multiple";
function MarketChart({ selected, onSelect }: {
  selected: Industry["id"];
  onSelect: (id: Industry["id"]) => void;
}) {
  const titleId = useId();
  const [metric, setMetric] = useState<Metric>("price");
  const sector = industries.find((row) => row.id === selected) ?? industries[0];
  const max = metric === "price" ? 800000 : 3.5;
  const fmt = metric === "price" ? usd : multiple;
  return (
    <div className={s.usMarketPanel}>
      <div className={s.usChartHeader}>
        <div>
          <h3 id={titleId}>What businesses actually sold for</h3>
          <p>U.S. reported closed sales · {MARKET_PERIOD}</p>
        </div>
        <div role="group" aria-label="Chart metric" className={s.usMetric}>
          <button type="button" aria-pressed={metric === "price"} onClick={() => setMetric("price")}>Sale price</button>
          <button type="button" aria-pressed={metric === "multiple"} onClick={() => setMetric("multiple")}>SDE multiple</button>
        </div>
      </div>
      <p className={s.usChartUnit}>
        {metric === "price" ? "Median closed sale price (USD)" : "Average sale-price-to-cash-flow multiple (×)"}
        {" · "}Select an industry to see its figures.
      </p>
      <div role="group" aria-labelledby={titleId} className={s.usBars}>
        {industries.map((row) => (
          <button className={s.usChartRow} key={row.id} type="button"
            aria-pressed={row.id === selected}
            onClick={() => onSelect(row.id)}>
            <span className={s.usChartLabel}>{row.label}</span>
            <strong>{fmt(row[metric])}</strong>
            <span className={s.usTrack} aria-hidden="true">
              <span className={s.usBar} style={{ width: (100 * row[metric] / max) + "%" }} />
            </span>
          </button>
        ))}
      </div>
      <dl className={s.usStats} aria-live="polite">
        <div><dt>Selected industry</dt><dd>{sector.label}</dd></div>
        <div><dt>Reported sales</dt><dd>{sector.sales.toLocaleString("en-US")}</dd></div>
        <div><dt>Median sale price</dt><dd>{usd(sector.price)}</dd></div>
        <div><dt>Median annual revenue</dt><dd>{usd(sector.revenue)}</dd></div>
        <div><dt>Median annual cash flow</dt><dd>{usd(sector.cashFlow)}</dd></div>
        <div><dt>Average cash-flow multiple</dt><dd>{multiple(sector.multiple)}</dd></div>
      </dl>
      <p className={s.usSource}>
        Source: <a href={REPORT_URL}>BizBuySell 2025 Insight Report</a>, full-year sector table.
        Reported cash flow generally refers to <a href={SDE_URL}>seller’s discretionary earnings (SDE)</a>, not revenue or profit after debt.
        The average multiple is not the ratio of the two medians. These reported marketplace transactions are not every U.S. sale; actual prices and terms vary.
      </p>
    </div>
  );
}

function NumberInput({ label, value, max, step = 1000, onChange, suffix = "USD" }: {
  label: string; value: number; max: number; step?: number;
  onChange: (value: number) => void; suffix?: string;
}) {
  const id = useId();
  // A text buffer lets someone clear the field and type a replacement
  // without the number jumping to zero on every intermediate keystroke.
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <div className={s.usField}>
      <label htmlFor={id}>{label}<span> ({suffix})</span></label>
      <input id={id} type="number" inputMode={suffix === "%" ? "decimal" : "numeric"}
        min={0} max={max} step={step} value={draft ?? value}
        onFocus={() => setDraft(String(value))}
        onChange={(event) => {
          setDraft(event.currentTarget.value);
          onChange(bounded(event.currentTarget.valueAsNumber, max));
        }}
        onBlur={() => setDraft(null)}
      />
    </div>
  );
}

function Plan({ role }: { role: "seller" | "buyer" }) {
  const items = role === "seller" ? [
    ["Days 1–30", "Get your books ready", "Reconcile three years of financials and tax returns. Document add-backs, contracts and owner responsibilities."],
    ["Days 31–60", "Set a defensible price", "Compare recent closed deals, define what transfers and prepare a confidential listing and transition plan."],
    ["Days 61–90", "Find and screen successors", "Use your industry network, local advisors and marketplace listings. Check funding, experience and operating plans before sharing sensitive records."],
  ] : [
    ["Days 1–30", "Set your limits", "Define your target industry, available equity, owner pay and cash buffer. Talk with lenders about realistic terms."],
    ["Days 31–60", "Verify the earnings", "Request tax returns, bank statements, contracts and documented SDE adjustments; model debt and a downturn."],
    ["Days 61–90", "Prepare an informed offer", "Confirm financing and working capital needs. Agree on a diligence plan and review the terms with your advisors."],
  ];
  return (
    <div className={s.usPlan}>
      <h3>{role === "seller" ? "Your first 90 days of sale preparation" : "Your first 90 days as a buyer"}</h3>
      <ol className={s.usSteps}>
        {items.map(([days, heading, body]) => (
          <li key={days}><span className={s.usDays}>{days}</span><strong>{heading}</strong><p>{body}</p></li>
        ))}
      </ol>
      <p className={s.usSource}>A preparation roadmap, not a promise to close a deal in 90 days.</p>
    </div>
  );
}

export function SellerChart() {
  const titleId = useId();
  const [selected, setSelected] = useState<Industry["id"]>("cleaning");
  const [sde, setSde] = useState(150000);
  const row = industries.find((item) => item.id === selected) ?? industries[0];
  return (
    <section id="us-seller-market" className={s.usSection} aria-labelledby={titleId}>
      <div className={s.usSectionHeader}>
        <small>Market research + working example</small>
        <h2 id={titleId}>Price your business with evidence.</h2>
      </div>
      <MarketChart selected={selected} onSelect={setSelected} />
      <div className={s.usModel}>
        <small>Illustrative model · not a valuation</small>
        <h3>Try your own annual owner earnings.</h3>
        <NumberInput label="Documented annual SDE" value={sde} max={10000000} onChange={setSde} />
        <div className={s.usModelResults} aria-live="polite">
          <div><span>Selected industry average</span><strong>{multiple(row.multiple)}</strong><small>{row.label}</small></div>
          <div><span>Working-price reference</span><strong>{usd(sellerValue(sde, row.multiple))}</strong><small>{usd(sde)} × {multiple(row.multiple)}</small></div>
        </div>
        <p className={s.usSource}>A single illustrative benchmark, not an appraisal, a range, an offer or cash you would receive. Consider location, customer concentration, equipment, lease, included assets, taxes and deal terms separately.</p>
      </div>
      <Plan role="seller" />
    </section>
  );
}

export function BuyerChart() {
  const titleId = useId();
  const [selected, setSelected] = useState<Industry["id"]>("cleaning");
  const [input, setInput] = useState(buyerDefaults);
  const model = buyerModel(input);
  const row = industries.find((item) => item.id === selected) ?? industries[0];
  const change = (key: Exclude<keyof typeof buyerDefaults, "split">, amount: number) => setInput((prev) => ({ ...prev, [key]: amount }));
  return (
    <section id="example" className={s.usSection} aria-labelledby={titleId}>
      <div className={s.usSectionHeader}>
        <small>Market research + financing example</small>
        <h2 id={titleId}>Compare your price with the market.</h2>
      </div>
      <MarketChart selected={selected} onSelect={setSelected} />
      <div className={s.usModel}>
        <small>Illustrative example · based on the guide’s fictional cleaning business</small>
        <h3>How much cash is left after debt?</h3>
        <p>Compare a working price with the market reference and stress-test a financing scenario. Change the assumptions below.</p>
        <div className={s.usInputs}>
          <NumberInput label="Annual documented SDE" value={input.sde} max={10000000} onChange={(v) => change("sde", v)} />
          <NumberInput label="Purchase price" value={input.price} max={10000000} onChange={(v) => change("price", v)} />
          <NumberInput label="Cash equity available" value={input.equity} max={10000000} onChange={(v) => change("equity", v)} />
          <NumberInput label="Annual bank interest rate" value={input.bankRate} max={30} step={0.25} suffix="%" onChange={(v) => change("bankRate", v)} />
          <NumberInput label="Annual owner pay target" value={input.ownerPay} max={10000000} onChange={(v) => change("ownerPay", v)} />
          <div className={s.usField}>
            <label htmlFor={titleId + "-finance"}>Financing mix</label>
            <select id={titleId + "-finance"} value={input.split ? "split" : "bank"}
              onChange={(e) => setInput((prev) => ({ ...prev, split: e.target.value === "split" }))}>
              <option value="split">Bank loan + seller note</option>
              <option value="bank">Bank loan only</option>
            </select>
          </div>
        </div>
        <button type="button" className={s.usReset} onClick={() => { setInput(buyerDefaults); setSelected("cleaning"); }}>Reset example</button>
        <p className={s.usSource}>Assumes {usd(input.closingUses)} in fees and opening cash uses, {usd(input.annualReserve)} per year for maintenance and incremental working capital, and a {usd(input.buffer)} annual pre-tax buffer for the ceiling. Bank loan: 10 years, fixed and fully amortizing monthly. With a seller note, it covers 12.5% of debt at 7% over 5 years, monthly, no balloon. Not a claim of SBA eligibility or a lender quote.</p>
        <div className={s.usModelResults} aria-live="polite">
          <div><span>Market reference (SDE × average)</span><strong>{usd(sellerValue(input.sde, row.multiple))}</strong><small>{row.label} · {multiple(row.multiple)}</small></div>
          <div><span>Stressed price ceiling</span><strong>{model.canMeetBufferWithoutDebt ? usd(model.priceCeiling) : "Not supported"}</strong><small>20% lower SDE; {usd(input.buffer)} buffer; fixed equity and other uses</small></div>
          <div><span>Monthly debt payments</span><strong>{usd(model.debtService / 12)}</strong><small>{usd(model.bankPrincipal)} bank · {usd(model.sellerPrincipal)} seller</small></div>
          <div><span>Annual cash after owner pay and debt</span><strong>{usd(model.baseResidual)}</strong><small>Before tax and unexpected costs</small></div>
          <div className={model.stressResidual < 0 ? s.usLoss : undefined}><span>Annual cash with 20% lower SDE</span><strong>{usd(model.stressResidual)}</strong><small>{model.stressResidual < 0 ? "Pre-tax shortfall" : "Pre-tax residual"}</small></div>
        </div>
        <p className={s.usSource}>These figures are a planning model, not net profit, a recommended bid or approval. Taxes, unexpected costs, additional debt and lender constraints can lower affordability. Compare the debt service and cash timing with a qualified advisor before committing.</p>
      </div>
      <Plan role="buyer" />
      <a href="https://dealovr.vercel.app/businesses">Compare businesses ↗</a>
    </section>
  );
}
