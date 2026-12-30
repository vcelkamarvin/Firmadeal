import { track } from "./analytics";
import { rates } from "../core/market";
import { geo } from "../core/geo";
import "./detail.css";
import { useCallback, useEffect, useState, useRef } from "react";
import {
  Share,
  MessageCircle,
  Images,
  X,
  Lock,
  MapPin,
  Send,
  ArrowUpRight,
  CircleCheck,
} from "lucide-react";
import { guideFor, industryPath } from "../core/industries";
import { Biz, usd, categoryUrl, inventory, states } from "../core/data";
import { acquire, benchmarks } from "../core/math";
import { Grid, Save, Compare, useGallery, Heading } from "./cards";
import { useUser } from "./state";
export function Rows({ rows }: { rows: Record<string, React.ReactNode> }) {
  return (
    <dl>
      {Object.entries(rows).map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}
const modes = ["Bank", "Seller", "Mixed", "All cash"] as const;
type Mode = (typeof modes)[number];
export function Calc({
  price = 485000,
  sde = 189000,
  onAsk,
}: {
  price?: number;
  sde?: number;
  onAsk?: (question: string) => void;
}) {
  const initial = {
    price,
    earnings: sde,
    down: Math.round(price * 0.25),
    rate: 9,
    term: 10,
    note: Math.round(price * 0.2),
    sellerRate: 6,
    sellerTerm: 5,
    expenses: 0,
    capital: 0,
    salary: 0,
    capex: 0,
    debt: 0,
    fees: 0,
  };
  const [mode, choose] = useState<Mode>("Bank"),
    [v, set] = useState(initial),
    [expanded, expand] = useState(false);
  const [baseline, compare] = useState<number | null>(null),
    [lower, reduce] = useState(false);
  const interacted = useRef(false);
  const observed = useRef(false),
    calculated = useRef(false);
  const cash = mode === "All cash",
    only = mode === "Seller";
  const loan = cash ? 0 : v.price - v.down,
    seller = only ? loan : mode === "Mixed" ? v.note : 0;
  const result = acquire(
    v.price,
    lower ? v.earnings * 0.8 : v.earnings,
    cash ? v.price : v.down,
    cash || only ? 0 : v.rate,
    cash || only ? 1 : v.term,
    seller,
    seller ? v.sellerRate : 0,
    seller ? v.sellerTerm : 1,
    v.expenses,
    v.capital,
    v.salary,
    v.capex,
    v.debt,
    v.fees,
  );
  useEffect(() => {
    const node = document.getElementById("calculator");
    if (!node || !window.IntersectionObserver) return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting) && !observed.current) {
        track("calculator_opened");
        observed.current = true;
        io.disconnect();
      }
    });
    io.observe(node);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!interacted.current || calculated.current || !result) return;
    const timer = setTimeout(() => {
      if (!calculated.current) {
        track("calculator_completed");
        calculated.current = true;
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [result, v, mode, lower]);
  function field(key: keyof typeof initial, label: string) {
    const term = key === "term" || key === "sellerTerm",
      percent = key === "rate" || key === "sellerRate";
    return (
      <label>
        {label}
        <input
          type="number"
          step={percent ? 0.1 : 1}
          min={term ? 1 : 0}
          max={term || percent ? 100 : 1e11}
          value={v[key] || ""}
          placeholder="0"
          onChange={(ev) => {
            compare(null);
            set({ ...v, [key]: +ev.target.value });
          }}
        />
      </label>
    );
  }
  function scenario(key: string) {
    compare(result?.annual ?? null);
    switch (key) {
      case "down":
        choose("Bank");
        set({ ...v, down: 100000 });
        break;
      case "manager":
        set({ ...v, salary: v.salary ? 0 : 75000 });
        expand(true);
        break;
      case "lower":
        reduce(!lower);
        break;
      case "seller":
        choose("Mixed");
        set({ ...v, note: Math.round(loan * 0.25) });
        expand(true);
        break;
      default:
        choose("Bank");
        set(initial);
        reduce(false);
        compare(null);
        expand(false);
    }
  }
  const delta = result && baseline !== null ? result.annual - baseline : null;
  return (
    <section
      id="calculator"
      onChangeCapture={() => {
        interacted.current = true;
      }}
      onClickCapture={(e) => {
        if (e.target instanceof HTMLButtonElement) interacted.current = true;
      }}
    >
      <h2>Could I afford this business?</h2>
      <p>
        {onAsk
          ? "We used this listing’s price and owner earnings."
          : "Use the sample business below or enter your own numbers."}{" "}
        Change any figure to update the estimate.
      </p>
      <div className="fields">
        {field("price", "Purchase price ($)")}
        {!cash && field("down", "Down payment ($)")}
        {!cash &&
          (only
            ? field("sellerRate", "Seller interest (%)")
            : field("rate", "Bank interest (%)"))}
        {!cash &&
          (only
            ? field("sellerTerm", "Seller term (years)")
            : field("term", "Bank term (years)"))}
        {!onAsk && field("earnings", "Annual owner earnings ($)")}
      </div>
      <details open={expanded} onToggle={(e) => expand(e.currentTarget.open)}>
        <summary>Financing type & additional costs · {mode}</summary>
        <div className="actions">
          {modes.map((t) => (
            <button
              key={t}
              aria-pressed={t === mode}
              className={t === mode ? "primary" : "secondary"}
              onClick={() => {
                compare(null);
                choose(t);
              }}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="fields">
          {mode === "Mixed" && (
            <>
              {field("note", "Seller loan ($)")}
              {field("sellerRate", "Seller interest (%)")}
              {field("sellerTerm", "Seller term (years)")}
            </>
          )}
          {field("expenses", "Closing expenses ($)")}
          {field("fees", "Financing fees ($)")}
          {field("capital", "Working capital ($)")}
          {field("salary", "Manager salary per year ($)")}
          {field("capex", "Equipment upkeep per year ($)")}
          {field("debt", "Other debt payments per month ($)")}
        </div>
      </details>
      {result ? (
        <div className="box soft" aria-live="polite">
          <div className="between">
            <b>Annual cash after debt</b>
            <strong
              style={{ color: result.annual < 0 ? "#b84438" : "#18764a" }}
            >
              {usd(result.annual)}
            </strong>
          </div>
          {delta !== null && (
            <small>
              {delta > 0 ? "+" : ""}
              {usd(delta)} per year versus your previous scenario
            </small>
          )}
          <Rows
            rows={{
              "Cash needed upfront": usd(result.initial),
              "Monthly debt payment": usd(result.payment),
              "Annual owner earnings (SDE)": usd(v.earnings),
              ...(lower
                ? { "After a 20% decline": usd(v.earnings * 0.8) }
                : {}),
              ...(v.salary || v.capex
                ? { "Manager & upkeep": usd(v.salary + v.capex) }
                : {}),
            }}
          />
          <details>
            <summary>Loan breakdown and returns</summary>
            <Rows
              rows={{
                "Bank loan": usd(result.bank),
                "Seller loan": usd(seller),
                "Annual debt service": usd(result.debt),
                "Monthly cash flow": usd(result.monthly),
                "Cash-on-cash return":
                  result.roi === null ? "—" : result.roi.toFixed(1) + "%",
                "Debt service coverage":
                  result.dscr === null ? "—" : result.dscr.toFixed(2) + "x",
                "Simple payback": result.payback
                  ? result.payback.toFixed(1) + " years"
                  : "—",
              }}
            />
          </details>
          {onAsk ? (
            <button className="primary" onClick={() => onAsk(questions[1])}>
              Ask Dealovr about financing
            </button>
          ) : (
            <a
              className="primary"
              href={"/businesses?max=" + Math.floor(v.price)}
            >
              See businesses within this price
            </a>
          )}
        </div>
      ) : (
        <p role="alert">
          Enter a positive price, nonnegative amounts, interest from 0 to 100%
          and terms of 1–100 whole years. The down payment and seller loan
          together can’t exceed the price.
        </p>
      )}
      <div className="whatIf">
        <b>What if I…</b>
        {v.price >= 100000 && (
          <button onClick={() => scenario("down")}>Put down $100,000</button>
        )}
        <button onClick={() => scenario("manager")}>
          {v.salary ? "Run it myself" : "Hire a $75K manager"}
        </button>
        <button onClick={() => scenario("lower")}>
          {lower ? "Restore earnings" : "Earn 20% less"}
        </button>
        {loan > 0 && (
          <button onClick={() => scenario("seller")}>
            Finance 25% of the loan through the seller
          </button>
        )}
        <button onClick={() => scenario("reset")}>Reset</button>
      </div>
      <small>
        First-year estimates before taxes. Financing requires approval. Owner
        earnings include pay for the owner’s work. We deduct replacement
        management, upkeep and debt payments, including both fixed-rate loans.
        Upfront cash includes your down payment, closing and financing fees, and
        working capital. Payback assumes level annual cash flow.
      </small>
    </section>
  );
}
export function History({ b }: { b: Biz }) {
  const [metric, set] = useState<"Revenue" | "SDE" | "EBITDA" | "Net income">(
      "Revenue",
    ),
    max = Math.max(...b.history.map((x) => x[metric]));
  return (
    <section id="financials">
      <h2>Financial performance</h2>
      <p>Simulated seller figures · Unaudited · USD</p>
      <div className="actions">
        {(["Revenue", "SDE", "EBITDA", "Net income"] as const).map((x) => (
          <button
            className={x === metric ? "primary" : "secondary"}
            key={x}
            onClick={() => set(x)}
          >
            {x}
          </button>
        ))}
      </div>
      <div className="chart">
        {b.history.map((x) => (
          <div key={x.year}>
            <b>{usd(x[metric])}</b>
            <i style={{ height: (125 * x[metric]) / max }} />
            {x.year}
          </div>
        ))}
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Fiscal year</th>
              {b.history.map((x) => (
                <th key={x.year}>{x.year}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(
              [
                "Revenue",
                "SDE",
                "EBITDA",
                "Net income",
                "Employees",
                "SDE margin",
              ] as const
            ).map((k) => (
              <tr key={k}>
                <td>{k}</td>
                {b.history.map((x) => (
                  <td key={x.year}>
                    {k === "SDE margin"
                      ? ((100 * x.SDE) / x.Revenue).toFixed(1) + "%"
                      : k === "Employees"
                        ? x.Employees
                        : usd(x[k])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        Sales grew {b.growthRate.toFixed(1)}% last year. At{" "}
        {usd(b.revenue - b.ebitda)}, operating costs before interest, taxes and
        depreciation include {usd(b.sde - b.ebitda)} of owner compensation in
        this example.
      </p>
      <details>
        <summary>How do I read these numbers?</summary>Net income is profit
        after expenses. EBITDA adds back interest, taxes, depreciation and
        amortization. SDE adds one working owner’s compensation and eligible
        adjustments. Neither measures the cash left after your loan and capital
        expenses.
      </details>
    </section>
  );
}
const questions = [
  "I’m interested in similar businesses with three years of financial records.",
  "Are similar businesses available with seller financing?",
  "I’m looking for a business with a manager in place. Are there similar listings?",
  "Would you help me find a similar business with transition support?",
  "What equipment and assets typically come with similar businesses?",
];
function CityMap({ city }: { city: string }) {
  const [active, enable] = useState(false);
  if (!geo[city]) return null;
  const [lat, lon] = geo[city];
  const bbox = [lon - 0.23, lat - 0.11, lon + 0.23, lat + 0.11].join(",");
  return active ? (
    <>
      <iframe
        className="cityMap"
        title={"Approximate area of " + city}
        loading="lazy"
        referrerPolicy="no-referrer"
        src={
          "https://www.openstreetmap.org/export/embed.html?bbox=" +
          bbox +
          "&layer=mapnik"
        }
      />
      <a
        className="link"
        href={"https://www.openstreetmap.org/#map=11/" + lat + "/" + lon}
        rel="noreferrer"
      >
        Explore {city} on OpenStreetMap ↗
      </a>
    </>
  ) : (
    <button className="secondary" onClick={() => enable(true)}>
      <MapPin size={17} />
      Show city map
    </button>
  );
}
function PriceContext({ b }: { b: Biz }) {
  const match: Record<string, string> = {
    "Commercial cleaning": "Cleaning",
    "Residential cleaning": "Cleaning",
    "Lawn care": "Landscaping",
    "Electrical contracting": "Electrical and mechanical contracting",
    "Accounting firms": "Accounting and tax practices",
    Retail: "Apparel stores",
  };
  const sector = match[b.sub] || b.sub;
  const average = rates[sector],
    benchmark = benchmarks[sector];
  return (
    <section>
      <h2>How does the price compare?</h2>
      <p>
        The asking price of {usd(b.price)} equals {b.multiple.toFixed(2)} times
        annual owner earnings or {(b.price / b.ebitda).toFixed(2)} times EBITDA.
        A multiple alone can’t predict how long it will take to earn back your
        investment.
      </p>
      {average && (
        <>
          <div className="priceBars">
            {[
              ["Asking multiple", b.multiple],
              ["Average sale multiple", average.multiple],
            ].map(([label, n]) => (
              <div key={label}>
                <div className="between">
                  <b>{label}</b>
                  <b>{Number(n).toFixed(2)}× earnings</b>
                </div>
                <i
                  style={{
                    width:
                      (100 * Number(n)) /
                        Math.max(b.multiple, average.multiple) +
                      "%",
                  }}
                />
              </div>
            ))}
          </div>
          <p>
            {sector} · {average.sales} U.S. sales reported to{" "}
            <a className="link" href={average.source}>
              BizBuySell in 2025 ↗
            </a>
            . Median time on market was {average.days} days. These national
            figures don’t account for local conditions or differences in assets.
          </p>
        </>
      )}
      {benchmark ? (
        <details>
          <summary>What range did similar businesses sell for?</summary>The
          middle half of reported U.S. sales fell between {benchmark[0]}× and{" "}
          {benchmark[2]}× owner earnings. Applied to this business, that would
          be {usd(benchmark[0] * b.sde)} to {usd(benchmark[2] * b.sde)}.{" "}
          <a
            className="link"
            href={
              "https://www.bizbuysell.com/learning-center/valuation-benchmarks/" +
              benchmark[3] +
              "/"
            }
          >
            BizBuySell, 2021–2025 ↗
          </a>
        </details>
      ) : (
        !average && (
          <p>
            No comparable sales benchmark is available for this category. Ask
            for recent closed sales with similar earnings and assets.
          </p>
        )
      )}
    </section>
  );
}
const blankInquiry = {
  email: "",
  message: "",
  amount: "",
  terms: "",
  docs: false,
};
type Inquiry = typeof blankInquiry;

export function Detail({ b }: { b: Biz }) {
  const { i, go, buttons, swipe } = useGallery(b),
    [gallery, open] = useState(false),
    [inquiry, setInquiry] = useState<Inquiry>(blankInquiry),
    [sent, markSent] = useState(false),
    [sending, setSending] = useState(false),
    [sendError, failSend] = useState(""),
    [formVisible, setFormVisible] = useState(false),
    { data, set, update, ready, notify, saveBeforeNavigation } = useUser();
  const modal = useRef<HTMLDialogElement>(null);
  const contact = useRef<HTMLElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const started = useRef(false);
  const requestId = useRef("");
  const draftKey = "dealovr-question-" + b.id;
  const stage = data.stages[b.id];
  const request = inquiry.docs && !data.docs[b.id];

  const beginContact = useCallback(() => {
    if (!started.current) {
      started.current = true;
      track("seller_contact_started");
    }
  }, []);
  const showForm = useCallback(() => {
    beginContact();
    contact.current?.scrollIntoView({ block: "start" });
    composer.current?.focus({ preventScroll: true });
  }, [beginContact]);
  useEffect(() => {
    try {
      // Preserve unfinished questions saved by the previous contact form.
      const legacy = sessionStorage.getItem(draftKey) || "";
      const saved = sessionStorage.getItem(draftKey + "-v2");
      setInquiry(
        saved ? JSON.parse(saved) : { ...blankInquiry, message: legacy },
      );
    } catch {}
    if (new URLSearchParams(location.search).has("contact")) showForm();
    const observer = new IntersectionObserver(
      ([entry]) => setFormVisible(entry.isIntersecting),
      { rootMargin: "0px 0px -80px 0px" },
    );
    if (contact.current) observer.observe(contact.current);
    return () => observer.disconnect();
  }, [draftKey, showForm]);
  function edit(changes: Partial<Inquiry>) {
    beginContact();
    markSent(false);
    failSend("");
    requestId.current = "";
    const next = { ...inquiry, ...changes };
    setInquiry(next);
    try {
      sessionStorage.setItem(draftKey + "-v2", JSON.stringify(next));
    } catch {}
  }
  function inquire(q = "", docs = false) {
    if (q) {
      const message = inquiry.message.includes(q)
        ? inquiry.message
        : [inquiry.message, q].filter(Boolean).join("\n");
      if (message.length > 1500)
        notify("Shorten your message to add a question.");
      else edit({ message, docs: docs || inquiry.docs });
    }
    showForm();
  }
  async function submitInquiry(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || sending || !inquiry.message.trim()) return;
    const site = new FormData(event.currentTarget).get("website");
    setSending(true);
    failSend("");
    try {
      requestId.current ||= crypto.randomUUID();
      const response = await fetch("/api/interest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: b.id,
          email: inquiry.email.trim(),
          message: inquiry.message.trim(),
          amount: inquiry.amount ? Number(inquiry.amount) : undefined,
          terms: inquiry.amount ? inquiry.terms : "",
          docs: !!request,
          consent: true,
          website: site,
          requestId: requestId.current,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.sent) {
        failSend(
          result.error || "Couldn’t send your inquiry. Please try again.",
        );
        return;
      }
    } catch {
      failSend("Couldn’t confirm delivery. Try again with the same message.");
      return;
    } finally {
      setSending(false);
    }
    requestId.current = "";

    const offer = inquiry.amount
      ? ["Indicative budget · " + usd(+inquiry.amount), inquiry.terms.trim()]
      : [];
    const text = [
      inquiry.message.trim(),
      ...offer,
      "Email · " + inquiry.email.trim(),
    ]
      .filter(Boolean)
      .join("\n");
    saveBeforeNavigation({
      messages: [
        ...data.messages,
        {
          id: b.id,
          text: "Sent to Dealovr" + " · " + text,
        },
      ],
      stages: {
        ...data.stages,
        [b.id]: !stage || stage === "Interested" ? "Contacted" : stage,
      },
      docs: request ? { ...data.docs, [b.id]: "Requested" } : data.docs,
    });
    try {
      sessionStorage.removeItem(draftKey);
      sessionStorage.removeItem(draftKey + "-v2");
    } catch {}
    setInquiry({ ...blankInquiry, email: inquiry.email });
    markSent(true);
    track("seller_contact_completed");
    if (inquiry.amount) track("demo_offer_saved");
    if (request) {
      track("document_requested");
      track("nda_requested");
    }
    started.current = false;
    if (new URLSearchParams(location.search).has("contact"))
      history.replaceState(null, "", location.pathname);
  }
  useEffect(() => {
    if (ready)
      set((x) => ({
        ...x,
        recent: [b.id, ...x.recent.filter((n) => n !== b.id)].slice(0, 12),
        events: { ...x.events, [b.id]: (x.events[b.id] || 0) + 1 },
      }));
  }, [ready, set, b.id]);
  useEffect(() => {
    if (!gallery) return;
    const dialog = modal.current;
    dialog?.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      dialog?.close();
      document.body.style.overflow = previous;
    };
  }, [gallery]);
  const close = () => open(false);
  const summary = {
    "Annual revenue": usd(b.revenue),
    "Owner earnings (SDE)": usd(b.sde),
    "Price / SDE": b.multiple.toFixed(2) + "x",
    "Est. down payment (25%)": usd(b.price * 0.25),
  };
  return (
    <main className="wrap page detail">
      <div className="crumb">
        <a href="/businesses">Businesses</a> /{" "}
        <a href={categoryUrl(b.cat)}>{b.cat}</a> / {b.place}
      </div>
      <div className="detailBody">
        <div>
          <div className="between dealTitle">
            <h1>{b.title}</h1>
            <div className="actions">
              <Save b={b} label />
              <Compare b={b} label />
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(location.href);
                    notify("Link copied");
                  } catch {
                    prompt("Share link", location.href);
                  }
                }}
              >
                <Share size={18} />
                Share
              </button>
            </div>
          </div>
          <div className="line muted">
            <MapPin size={17} />
            {b.place} · {b.sub} · Est. {b.year}
          </div>
          <div className={"gallery n" + b.photos.length} {...swipe}>
            {b.photos.slice(0, 5).map((src, j) => (
              <button
                key={j}
                onClick={() => {
                  go(j || i);
                  open(true);
                }}
              >
                <img
                  src={j ? src : b.photos[i]}
                  alt={b.sub + " photo " + ((j || i) + 1)}
                />
              </button>
            ))}
            <button className="secondary" onClick={() => open(true)}>
              <Images size={17} />
              All {b.photos.length} photos
            </button>
          </div>
          <small>This sample listing uses representative photos.</small>
          <div className="jump">
            <a href="#overview">Overview</a>
            <a href="#financials">Financials</a>
            <a href="#calculator">Financing</a>
            <a href="#handoff">Handover</a>
            <a href="#records">Documents</a>
          </div>
          <div className="dealFigures">
            <div className="between">
              <div>
                <small>Asking price</small>
                <strong>{usd(b.price)}</strong>
              </div>
              {b.finance && <span>Seller financing available</span>}
            </div>
            <Rows rows={summary} />
            <a href="#calculator" className="link">
              Calculate financing →
            </a>
          </div>
          <section id="overview">
            <h2>At a glance</h2>
            <p>{b.operation}</p>
            <Rows
              rows={{
                Employees: b.staff - 1 + " full-time, 1 part-time",
                "Owner involvement": b.hours + " hours a week",
                "Recurring sales": b.recurring + "%",
                Premises: b.prop
                  ? "Property included"
                  : b.remote
                    ? "Remote"
                    : "Leased · " +
                      usd(Math.round((b.revenue * 0.052) / 12)) +
                      " a month",
              }}
            />
            <details>
              <summary>Day-to-day operations</summary>
              <p>
                The owner spends {b.hours} hours a week on{" "}
                {b.hours < 25
                  ? "pricing and account reviews while a manager runs daily scheduling"
                  : "scheduling, purchasing and resolving customer issues"}
                . Ask to shadow a full week before making an offer.
              </p>
              <p>
                {b.recurring
                  ? usd((b.revenue * b.recurring) / 100) +
                    " of last year’s sales came from recurring work. Check which customers are likely to stay after a change of ownership."
                  : "Sales depend on individual purchases. Check the mix of new and returning customers."}
              </p>
            </details>
          </section>
          <History b={b} />
          <section>
            <h2>What’s included</h2>
            <Rows
              rows={{
                Equipment: b.assets,
                Inventory: b.tags.includes("Inventory included")
                  ? "Included"
                  : "Negotiable",
                Property: b.prop
                  ? "Included"
                  : b.remote
                    ? "Excluded"
                    : "Lease subject to consent",
                Training: b.training + " weeks",
                "Contracts & permits": "Subject to approval",
                "Cash & receivables": "Excluded",
              }}
            />
          </section>
          <section>
            <h2>Location & customers</h2>
            <p>
              {b.city}, {states[b.state]} · Approximate area only.{" "}
              {b.remote
                ? "Review how much sales depend on local fulfillment."
                : "Map where customers come from and check how drive times and local competition affect " +
                  b.growth +
                  "."}
            </p>
            <CityMap city={b.city} />
          </section>
          <PriceContext b={b} />
          <Calc price={b.price} sde={b.sde} onAsk={inquire} />
          <section id="handoff">
            <h2>Taking over from the seller</h2>
            <Rows
              rows={{
                "Reason for selling": b.reason,
                "Training offered": b.training + " weeks",
                "Seller financing": b.finance
                  ? "Available for discussion"
                  : "Ask the owner",
              }}
            />
            <button className="secondary" onClick={() => inquire(questions[3])}>
              Ask about the transition
            </button>
          </section>
          <section id="records">
            <h2>Confidential documents</h2>
            <p>Review a sample NDA and request a sample financial statement.</p>
            {data.docs[b.id] ? (
              <a href="/dashboard/documents" className="link">
                View document request →
              </a>
            ) : (
              <button
                className="secondary"
                onClick={() => inquire(questions[0], true)}
              >
                <Lock size={16} />
                Request financial information
              </button>
            )}
          </section>
          <section>
            {stage ? (
              <a className="link" href="/dashboard/acquisitions">
                Track acquisition · {stage} →
              </a>
            ) : (
              <button
                className="secondary"
                onClick={() => {
                  update({ stages: { ...data.stages, [b.id]: "Interested" } });
                  track("acquisition_progress");
                  notify("Added to your acquisition tracker");
                }}
              >
                Track this acquisition
              </button>
            )}
          </section>
        </div>
        <aside
          className="panel box contactPanel"
          id="contact-seller"
          ref={contact}
          aria-labelledby="message-title"
        >
          <div className="sellerContactTitle">
            <div className="quotePrice">
              <small>Asking price</small>
              <strong>{usd(b.price)}</strong>
              <a className="link" href="#calculator">
                Calculate financing →
              </a>
            </div>
            <h2 id="message-title">Find a similar business</h2>

            <p className="sampleInfo">
              Sample listing. Share your criteria with the Dealovr team.
            </p>
          </div>
          {(sent || data.messages.some((m) => m.id === b.id)) && (
            <a
              className="threadLink link line"
              href={"/dashboard/messages#demo-" + b.id}
              role="status"
            >
              <CircleCheck size={16} /> {sent ? "Sent to Dealovr · " : ""}View
              inquiry <ArrowUpRight size={16} />
            </a>
          )}
          <form onSubmit={submitInquiry}>
            <fieldset disabled={sending}>
              <input hidden name="website" tabIndex={-1} autoComplete="off" />
              <label>
                Email
                <input
                  name="email"
                  autoComplete="off"
                  type="email"
                  required
                  maxLength={254}
                  value={inquiry.email}
                  onChange={(e) => edit({ email: e.target.value })}
                  placeholder="buyer@example.com"
                />
              </label>
              <label>
                Message
                <textarea
                  name="message"
                  ref={composer}
                  required
                  maxLength={1500}
                  value={inquiry.message}
                  onChange={(e) => edit({ message: e.target.value })}
                  placeholder="What kind of business are you looking for?"
                />
              </label>
              <div
                className="askQuick"
                role="group"
                aria-label="Add a question"
              >
                {[
                  "Financials",
                  "Financing",
                  "Owner’s role",
                  "Handover",
                  "What’s included?",
                ].map((label, i) => (
                  <button
                    type="button"
                    key={label}
                    aria-pressed={inquiry.message.includes(questions[i])}
                    onClick={() => {
                      const q = questions[i];
                      if (inquiry.message.includes(q))
                        edit({
                          message: inquiry.message.replace(q, "").trim(),
                        });
                      else {
                        const message = [inquiry.message, q]
                          .filter(Boolean)
                          .join("\n");
                        if (message.length <= 1500) edit({ message });
                        else notify("Shorten your message to add a question.");
                      }
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <label>
                Your budget ($) <span className="optional">Optional</span>
                <input
                  name="offer"
                  type="number"
                  min={1}
                  max={99999999999}
                  inputMode="numeric"
                  placeholder={"For example, " + usd(b.price)}
                  value={inquiry.amount}
                  onChange={(e) => edit({ amount: e.target.value })}
                />
              </label>
              {inquiry.amount && (
                <label>
                  Budget details <span className="optional">Optional</span>
                  <textarea
                    name="terms"
                    maxLength={500}
                    placeholder="Financing, timing or conditions"
                    value={inquiry.terms}
                    onChange={(e) => edit({ terms: e.target.value })}
                  />
                </label>
              )}
              {!data.docs[b.id] ? (
                <label className="check">
                  <input
                    type="checkbox"
                    checked={!!request}
                    onChange={(e) =>
                      edit({
                        docs: e.target.checked,
                        ...(e.target.checked && !inquiry.message
                          ? { message: questions[0] }
                          : {}),
                      })
                    }
                  />
                  I’d like to see financial records
                </label>
              ) : (
                <a
                  className="line link recordsLink"
                  href="/dashboard/documents"
                >
                  <Lock size={14} />
                  Open document request →
                </a>
              )}
              <button
                type="submit"
                className="primary"
                disabled={sending || !ready || !inquiry.message.trim()}
              >
                <Send size={17} /> {sending ? "Sending…" : "Send to Dealovr"}
              </button>
            </fieldset>
            {sendError && <p role="alert">{sendError}</p>}
            <small>
              We’ll share your inquiry and email with the Dealovr team so they
              can reply by email.
            </small>
          </form>
        </aside>
      </div>
      {!formVisible && (
        <div className="stickyContact">
          <strong>{usd(b.price)}</strong>
          <button className="primary" onClick={showForm}>
            <MessageCircle size={18} /> Ask Dealovr
          </button>
        </div>
      )}
      {b.sub === "Pool maintenance" && (
        <a className="link" href={industryPath(b.sub)}>
          Calculate pool route revenue →
        </a>
      )}
      {guideFor(b.sub) && (
        <a className="link" href={industryPath(guideFor(b.sub)!)}>
          {guideFor(b.sub)} valuation guide →
        </a>
      )}
      <Heading title={"More in " + b.cat} href={categoryUrl(b.cat)} />
      <Grid
        items={inventory.filter((x) => x.cat === b.cat && x !== b).slice(0, 4)}
      />
      {gallery && (
        <dialog
          className="dealDialog"
          ref={modal}
          aria-label="Gallery"
          onCancel={close}
        >
          <div className="overlay viewer" {...swipe}>
            <button className="close" onClick={close} aria-label="Close">
              <X />
            </button>
            <img src={b.photos[i]} alt={b.title} />
            {buttons}
            <p>
              {b.sub} · Representative image {i + 1} of {b.photos.length}
            </p>
          </div>
        </dialog>
      )}
    </main>
  );
}
