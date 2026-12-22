"use client";
import { useEffect, useState } from "react";
import { funnels, logKey, track } from "./analytics";
import { useUser } from "./state";
import { inventory, usd, detailUrl } from "../core/data";
import { rates } from "../core/market";

type Hit = {
  market: string;
  event: string;
  page: string;
  time: string;
  variant: string;
};
const modules = [
  "Overview",
  "Analytics",
  "Listings",
  "Users",
  "Buyers",
  "Sellers",
  "Leads",
  "Subscriptions",
  "Verification",
  "Content",
];
const fmt = (n: number) =>
  n.toLocaleString("en-US", { maximumFractionDigits: 2 });
function Table({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            {head.map((x) => (
              <th key={x}>{x}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((v, j) => (
                <td key={j}>{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Journeys() {
  const [hits, load] = useState<Hit[]>([]);
  const [variant, choose] = useState("baseline");
  useEffect(() => {
    function read() {
      try {
        const saved = JSON.parse(localStorage.getItem(logKey) || "[]");
        if (Array.isArray(saved))
          load(
            saved.filter(
              (x) =>
                x?.market === "US" &&
                typeof x.event === "string" &&
                typeof x.page === "string" &&
                typeof x.variant === "string" &&
                Number.isFinite(Date.parse(x.time)),
            ),
          );
      } catch {
        load([]);
      }
    }
    read();
    window.addEventListener("storage", read);
    return () => window.removeEventListener("storage", read);
  }, []);
  const selected = hits.filter((h) => h.variant === variant);
  const sessions: Hit[][] = [];
  let last = -Infinity;
  for (const h of selected) {
    const t = Date.parse(h.time);
    if (t - last >= 1800000) sessions.push([]);
    sessions[sessions.length - 1].push(h);
    last = t;
  }
  return (
    <section>
      <h2>Conversion by visit</h2>
      <p>
        {sessions.length} local visits · {selected.length} events. After 30
        minutes of inactivity a new visit begins. A visit must reach each step
        in order. A drop can include a visit still in progress.
      </p>
      <label>
        Experiment variant
        <select value={variant} onChange={(e) => choose(e.target.value)}>
          {Array.from(new Set(["baseline", ...hits.map((h) => h.variant)])).map(
            (v) => (
              <option key={v}>{v}</option>
            ),
          )}
        </select>
      </label>
      {Object.entries(funnels).map(([name, steps]) => {
        const reached = steps.map(() => 0);
        for (const visit of sessions) {
          let i = 0;
          for (const hit of visit) if (hit.event === steps[i]) reached[i++]++;
        }
        return (
          <div key={name}>
            <h3 style={{ margin: "24px 0 12px" }}>{name} funnel</h3>
            <Table
              head={[
                "Step",
                "Events",
                "Visits reached",
                "Drop from prior step",
              ]}
              rows={steps.map((event, i) => {
                const prior = reached[i - 1];
                return [
                  event.replaceAll("_", " "),
                  selected.filter((h) => h.event === event).length,
                  reached[i],
                  prior ? fmt(100 * (1 - reached[i] / prior)) + "%" : "—",
                ];
              })}
            />
          </div>
        );
      })}
      <details>
        <summary>Recent event sources</summary>
        <Table
          head={["Event", "Source page", "Local time"]}
          rows={selected
            .slice(-60)
            .reverse()
            .map((h) => [
              h.event,
              h.page,
              new Date(h.time).toLocaleString("en-US"),
            ])}
        />
      </details>
      <small>
        Only the most recent 1,000 browser events are retained. Completed
        checkout represents the demo flow. Payment confirmation and revenue
        require a billing connection.
      </small>
    </section>
  );
}

const fields = [
  "Opening paid accounts",
  "New paying customers",
  "Monthly share %",
  "Annual share %",
  "Premium annual share %",
  "Monthly churn %",
  "Annual renewal %",
  "Acquisition cost per customer ($)",
  "Monthly ad spend ($)",
  "Monthly infrastructure ($)",
  "Processing fee %",
];
function scenario([
  base,
  added,
  m,
  a,
  p,
  churn,
  renew,
  cac,
  ads,
  infra,
  fee,
]: number[]) {
  if (Math.abs(m + a + p - 100) > 0.00001) return null;
  const monthly = (m * 79) / 100,
    yearly = (a * 399 + p * 799) / 100;
  const keep = 1 - churn / 100,
    annualKeep = 1 - (1 - renew / 100) / 12;
  const arpu = monthly + yearly / 12;
  const recurring =
    monthly * (base * keep + added) +
    (yearly * (base * annualKeep + added)) / 12;
  const cash =
    monthly * (base * keep + added) + yearly * ((base * renew) / 1200 + added);
  const take = 1 - fee / 100;
  const ltv =
    (monthly ? (monthly * 100) / churn : 0) +
    (yearly ? (yearly * 100) / (100 - renew) : 0);
  return {
    "Plan-weighted monthly ARPU": "$" + fmt(arpu),
    "Recognized revenue this month / MRR": usd(recurring),
    "Cash collected this month": usd(cash),
    "Cash processing fees": usd((cash * fee) / 100),
    "Annualized recurring revenue": usd(recurring * 12),
    "Monthly contribution after allocated fees":
      usd(recurring * take) + " (" + fmt(100 - fee) + "%)",
    "After ads and infrastructure": usd(recurring * take - ads - infra),
    "Expected lifetime contribution":
      take === 0
        ? "$0"
        : Number.isFinite(ltv)
          ? usd(ltv * take)
          : "Unbounded at this retention",
    "CAC payback": take ? fmt(cac / (arpu * take)) + " months" : "—",
    "Break-even active accounts": take
      ? fmt(Math.ceil((ads + infra) / (arpu * take)))
      : "—",
  };
}
function Planner() {
  const [v, set] = useState([100, 10, 40, 50, 10, 4, 70, 120, 1200, 300, 3]);
  const result = scenario(v);
  const [flat, edit] = useState(55);
  return (
    <section>
      <h2>Revenue scenarios</h2>
      <p>
        Internal assumptions only. These figures are independent of demo
        activity.
      </p>
      <label>
        Baseline monthly revenue per account ($)
        <input
          type="number"
          min={0}
          step="0.01"
          value={flat || ""}
          onChange={(e) => edit(Math.max(0, +e.target.value))}
        />
      </label>
      <Table
        head={["Paying accounts", "Monthly revenue", "Annualized revenue"]}
        rows={[100, 250, 500, 1000, 2500, 5000].map((n) => [
          fmt(n),
          usd(flat * n),
          usd(flat * n * 12),
        ])}
      />
      <h3 style={{ marginTop: 28 }}>Plan mix scenario</h3>
      <p>
        Uses $79 monthly, $399 annual and $799 premium annual pricing. This
        replaces the flat baseline above.
      </p>
      <div className="fields">
        {fields.map((label, i) => (
          <label key={label}>
            {label}
            <input
              type="number"
              min={0}
              max={label.includes("%") ? 100 : undefined}
              step={i < 2 ? 1 : "any"}
              placeholder="0"
              value={v[i] || ""}
              onChange={(e) => {
                const x = Math.max(0, +e.target.value);
                set(
                  v.map((old, j) =>
                    j !== i
                      ? old
                      : i < 2
                        ? Math.floor(x)
                        : label.includes("%")
                          ? Math.min(x, 100)
                          : x,
                  ),
                );
              }}
            />
          </label>
        ))}
      </div>
      {result ? (
        <div aria-live="polite" className="box soft">
          <dl>
            {Object.entries(result).map(([k, val]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{val}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : (
        <p role="alert">
          Plan shares must total 100%. Current total is{" "}
          {fmt(v[2] + v[3] + v[4])}%.
        </p>
      )}
      <details>
        <summary>How the model works</summary>
        <p>
          New accounts start at the beginning of the month. Opening monthly
          accounts churn before billing. One twelfth of annual accounts come up
          for renewal each month. Annual plans collect upfront and recognize one
          twelfth each month. The model allocates processing costs across the
          term for contribution and assumes no taxes or refunds.
        </p>
        <p>
          Lifetime contribution uses constant plan-specific renewal rates and
          excludes fixed costs and acquisition spend. Payback divides CAC by
          monthly contribution per account. CAC is a separate efficiency input.
          Only ad spend and infrastructure enter fixed costs for break-even.
        </p>
      </details>
    </section>
  );
}

function Review() {
  const { data, update, notify } = useUser();
  const [q, set] = useState("");
  const d = data.draft;
  const list = inventory.filter((b) =>
    (b.title + " " + b.place + " " + b.cat)
      .toLowerCase()
      .includes(q.toLowerCase()),
  );
  return (
    <section>
      <h2>Listing review</h2>
      {d.title ? (
        <div className="box">
          <h3>{d.title}</h3>
          <p>
            {d.industry} · {d.state} · {d.status || "Draft"}
          </p>
          <div className="actions">
            {["In review", "Active", "Paused", "Sold"].map((status) => (
              <button
                key={status}
                className="secondary"
                disabled={status === d.status}
                onClick={() => {
                  update({ draft: { ...d, status } });
                  track("admin_listing_status_changed");
                  notify("Local status updated");
                }}
              >
                {status}
              </button>
            ))}
          </div>
          <small>
            These changes affect your local draft only. No listing is published.
          </small>
        </div>
      ) : (
        <p>
          No local draft to review.{" "}
          <a className="link" href="/create-listing">
            Create a test draft
          </a>
        </p>
      )}
      <label>
        Search {inventory.length} demonstration listings
        <input
          value={q}
          onChange={(e) => set(e.target.value)}
          placeholder="Title, industry or city"
        />
      </label>
      <Table
        head={["Listing", "Location", "Local views", "Messages"]}
        rows={list.map((b) => [
          <a className="link" key={b.id} href={detailUrl(b)}>
            {b.title}
          </a>,
          b.place,
          data.events[b.id] || 0,
          data.messages.filter((m) => m.id === b.id).length,
        ])}
      />
    </section>
  );
}
export function Admin({ name }: { name: string }) {
  const { data } = useUser();
  const current = modules.find((m) => m.toLowerCase() === name) || "Overview";
  const overview = current === "Overview";
  const [group, pick] = useState<"state" | "cat">("state");
  const counts = inventory.reduce<Record<string, number>>((acc, b) => {
    acc[b[group]] = (acc[b[group]] || 0) + 1;
    return acc;
  }, {});
  return (
    <main className="wrap page narrow">
      <h1>US administration</h1>
      <p>
        Dealovr · Private preview. Only this browser’s test data and US fixtures
        are shown.
      </p>
      <nav
        aria-label="Administration"
        className="actions"
        style={{ display: "flex", gap: 8 }}
      >
        {modules.map((m) => (
          <a
            href={m === "Overview" ? "/admin" : "/admin/" + m.toLowerCase()}
            key={m}
            className={current === m ? "primary" : "secondary"}
          >
            {m}
          </a>
        ))}
      </nav>
      {current === "Users" && (
        <section>
          <h2>Browser profile</h2>
          <p>
            {data.profile.name
              ? "A local profile is present."
              : "This browser is in guest mode."}{" "}
            Role preference is {data.profile.role || "unspecified"}. Account
            authentication and profile verification are offline.
          </p>
        </section>
      )}
      {current === "Buyers" && (
        <section>
          <h2>Acquisition activity</h2>
          <p>
            {data.saved.length} saved listings · {data.searches.length} saved
            searches · {data.compare.length} selected for comparison
          </p>
          {Object.keys(data.stages).length ? (
            <Table
              head={["Listing ID", "Current stage"]}
              rows={Object.entries(data.stages)}
            />
          ) : (
            <p>No local acquisitions tracked.</p>
          )}
        </section>
      )}
      {current === "Sellers" && (
        <section>
          <h2>Seller progress</h2>
          <p>
            {data.draft.status || "No local draft"} · {data.photos.length}{" "}
            photos · {data.draft.plan || "No plan selected"}
          </p>
          <a className="link" href="/admin/listings">
            Review local inventory →
          </a>
        </section>
      )}
      {overview && (
        <section>
          <h2>Local activity</h2>
          <Table
            head={["Metric", "Count"]}
            rows={[
              [
                "Listings viewed",
                Object.values(data.events).reduce((a, b) => a + b, 0),
              ],
              ["Saved businesses", data.saved.length],
              ["Saved searches", data.searches.length],
              ["Messages", data.messages.length],
              ["Document requests", Object.keys(data.docs).length],
              ["Tracked acquisitions", Object.keys(data.stages).length],
              ["Seller draft", data.draft.status || "None"],
              ["Plan selection", data.draft.plan || "None"],
            ]}
          />
        </section>
      )}
      {overview && (
        <section>
          <h2>Inventory</h2>
          <label>
            Group listings by
            <select
              value={group}
              onChange={(e) => pick(e.target.value === "cat" ? "cat" : "state")}
            >
              <option value="state">State</option>
              <option value="cat">Industry</option>
            </select>
          </label>
          <Table
            head={[group === "state" ? "State" : "Industry", "Demo listings"]}
            rows={Object.entries(counts)}
          />
        </section>
      )}
      {(overview || current === "Analytics") && <Journeys />}
      {current === "Listings" && <Review />}
      {current === "Subscriptions" && <Planner />}
      {current === "Verification" && (
        <section>
          <h2>Document access</h2>
          <p>
            All demo identities and financial claims are unverified. NDA actions
            are simulated.
          </p>
          {Object.keys(data.docs).length ? (
            <Table
              head={["Listing ID", "Local access state"]}
              rows={Object.entries(data.docs)}
            />
          ) : (
            <p>No requests in this browser.</p>
          )}
        </section>
      )}
      {current === "Leads" && (
        <section>
          <h2>US prospecting is off</h2>
          <p>
            Florida, Texas, Arizona, North Carolina and Georgia are the initial
            regions. This preview has no connected contact list. It sends no
            outreach and creates no public listings from prospects.
          </p>
        </section>
      )}
      {current === "Content" && (
        <section>
          <h2>2025 benchmark references</h2>
          <p>
            Review the source for each industry before refreshing valuation
            copy.
          </p>
          <Table
            head={["Industry", "Sales", "Multiple", "Median days"]}
            rows={Object.entries(rates).map(([name, r]) => [
              <a key={name} className="link" href={r.source}>
                {name}
              </a>,
              r.sales,
              r.multiple.toFixed(2) + "×",
              r.days,
            ])}
          />
        </section>
      )}
    </main>
  );
}
