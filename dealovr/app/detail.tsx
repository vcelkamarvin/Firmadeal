import { track } from "./analytics";
import { rates } from "../core/market";
import { geo } from "../core/geo";
import "./detail.css";
import { useEffect, useState, useRef } from "react";
import { Share, MessageCircle, Images, X, Lock, MapPin } from "lucide-react";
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
              Ask the seller about financing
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
  "Can you share the last three years of financial statements?",
  "Is seller financing available? What down payment, interest rate and repayment term would you expect?",
  "Which parts of the business do you run personally?",
  "Would you be available for a transition period?",
  "What’s included in the asking price?",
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
export function Detail({ b }: { b: Biz }) {
  const { i, go, buttons, swipe } = useGallery(b),
    [gallery, open] = useState(false),
    [contact, ask] = useState(""),
    [question, write] = useState(""),
    [sent, markSent] = useState(false),
    { data, set, update, ready, notify, saveBeforeNavigation } = useUser();
  const modal = useRef<HTMLDialogElement>(null);
  const draftKey = "dealovr-question-" + b.id;
  function editMessage(text: string) {
    write(text);
    try {
      sessionStorage.setItem(draftKey, text);
    } catch {}
  }
  function restore() {
    try {
      return sessionStorage.getItem(draftKey) || "";
    } catch {
      return "";
    }
  }
  const request = contact === "Request financial information";
  useEffect(() => {
    if (new URLSearchParams(location.search).has("contact")) {
      track("seller_contact_started");
      ask("Message seller");
      try {
        write(sessionStorage.getItem(draftKey) || "");
      } catch {}
    }
  }, [draftKey]);
  function inquire(q = "", docs = false) {
    track("seller_contact_started");
    ask(docs ? "Request financial information" : "Message seller");
    const previous = restore();
    write(
      docs
        ? q
        : [previous, q && !previous.includes(q) ? q : ""]
            .filter(Boolean)
            .join("\n")
            .slice(0, 1500),
    );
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
    if (!contact && !gallery) return;
    const dialog = modal.current;
    dialog?.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      dialog?.close();
      document.body.style.overflow = previous;
    };
  }, [contact, gallery]);
  const cta = (
    <button className="primary" onClick={() => inquire()}>
      <MessageCircle size={18} /> Message seller
    </button>
  );
  const stage = data.stages[b.id];
  const close = () => {
    if (new URLSearchParams(location.search).has("contact"))
      history.replaceState(null, "", location.pathname);
    ask("");
    open(false);
  };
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
        <a href={categoryUrl(b.cat)}>{b.cat}</a> / {b.place} · Demo listing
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
              alt={b.sub + " photo " + (j + 1)}
            />
          </button>
        ))}
        <button className="secondary" onClick={() => open(true)}>
          <Images size={17} />
          All {b.photos.length} photos
        </button>
      </div>
      <small>Demo only · Representative photos</small>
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
      <div className="jump">
        <a href="#overview">Overview</a>
        <a href="#financials">Financials</a>
        <a href="#calculator">Financing</a>
        <a href="#handoff">Handover</a>
        <a href="#records">Documents</a>
      </div>
      {(sent || data.messages.some((x) => x.id === b.id)) && (
        <a
          role="status"
          href={"/dashboard/messages#demo-" + b.id}
          className="threadLink link line"
        >
          <MessageCircle size={17} />
          {sent ? "Demo inquiry saved · " : ""}Open conversation →
        </a>
      )}
      <div className="detailBody">
        <div>
          <div className="mobileFigures">
            <strong>{usd(b.price)}</strong> asking price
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
            <p>Try the demo NDA and request a sample financial statement.</p>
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
        <aside className="panel box">
          <div className="muted">Asking price</div>
          <div className="between panelTop">
            <strong>{usd(b.price)}</strong>
            {cta}
          </div>
          <Rows rows={summary} />
          {b.finance && <b className="green">Seller financing available</b>}
          <button
            className="secondary"
            onClick={() => inquire(questions[0], true)}
          >
            Request financial information
          </button>
          <a className="link" href="#calculator">
            Calculate financing →
          </a>
          <div className="askQuick">
            <b>Ask the seller</b>
            {[
              ["What’s included?", 4],
              ["Owner’s role", 2],
              ["Training", 3],
            ].map(([label, index]) => (
              <button key={label} onClick={() => inquire(questions[+index])}>
                {label} ↗
              </button>
            ))}
          </div>
        </aside>
      </div>
      <div className="stickyContact">
        <strong>{usd(b.price)}</strong>
        {cta}
      </div>
      <Heading title={"More in " + b.cat} href={categoryUrl(b.cat)} />
      <Grid
        items={inventory.filter((x) => x.cat === b.cat && x !== b).slice(0, 4)}
      />
      {(contact || gallery) && (
        <dialog
          className="dealDialog"
          ref={modal}
          aria-label={gallery ? "Gallery" : contact}
          onCancel={close}
        >
          {gallery ? (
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
          ) : (
            <div className="overlay">
              <form
                className="box"
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  const name = String(f.get("name")).trim();
                  if (!name || !question.trim()) return;
                  if (
                    !saveBeforeNavigation({
                      messages: [
                        ...data.messages,
                        { id: b.id, text: contact + " · " + question.trim() },
                      ],
                      stages: {
                        ...data.stages,
                        [b.id]:
                          !stage || stage === "Interested"
                            ? "Contacted"
                            : stage,
                      },
                      profile: { ...data.profile, name },
                      docs:
                        request && !data.docs[b.id]
                          ? { ...data.docs, [b.id]: "Requested" }
                          : data.docs,
                    })
                  )
                    return;
                  if (!request)
                    try {
                      sessionStorage.removeItem(draftKey);
                    } catch {}
                  markSent(true);
                  track("seller_contact_completed");
                  if (request) {
                    track("document_requested");
                    track("nda_requested");
                  }
                  close();
                  document
                    .querySelector(".dealTitle")
                    ?.scrollIntoView({ block: "start" });
                }}
              >
                <div className="between">
                  <h3>{contact}</h3>
                  <button type="button" aria-label="Close" onClick={close}>
                    <X />
                  </button>
                </div>
                <div className="messageListing">
                  <img alt="" src={b.photos[0]} />
                  <div>
                    <b>{b.title}</b>
                    <small>
                      {b.place} · {usd(b.price)}
                    </small>
                  </div>
                </div>
                <small>Demo · Only saved on this device</small>
                <label>
                  Display name
                  <input
                    name="name"
                    defaultValue={data.profile.name}
                    required
                    pattern=".*\S.*"
                    maxLength={70}
                  />
                </label>
                {!request && (
                  <div className="askQuick">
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
                        aria-pressed={question.includes(questions[i])}
                        onClick={() => {
                          const q = questions[i];
                          const next = question.includes(q)
                            ? question.replace(q, "").trim()
                            : [question.trim(), q].filter(Boolean).join("\n");
                          if (next.length <= 1500) editMessage(next);
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}
                <label>
                  Message
                  <textarea
                    name="message"
                    required
                    maxLength={1500}
                    value={question}
                    onChange={(e) =>
                      request
                        ? write(e.target.value)
                        : editMessage(e.target.value)
                    }
                    placeholder="What would you like to know?"
                  />
                </label>
                <button disabled={!question.trim()} className="primary">
                  <MessageCircle size={16} /> Send demo message
                </button>
              </form>
            </div>
          )}
        </dialog>
      )}
    </main>
  );
}
