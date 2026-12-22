import { useState } from "react";
import {
  byId,
  inventory,
  usd,
  detailUrl,
  states,
  groups,
  Biz,
} from "../core/data";
import { acquire } from "../core/math";
import { Form, useUser } from "./state";
import { Heading, Grid } from "./cards";
import { track } from "./analytics";
import { IndustryArt } from "./steps";
import { Rows } from "./detail";
const pipeline = [
  "Interested",
  "Contacted",
  "Reviewing information",
  "NDA completed",
  "Due diligence",
  "Negotiating",
  "Completed",
  "Archived",
];
function match(b: Biz, p: Form) {
  return (
    (!p.industry || [b.sub, b.cat].includes(p.industry)) &&
    (!p.state || p.state === b.state) &&
    (!+p.budget || b.price <= +p.budget)
  );
}
function Add({ id }: { id?: number }) {
  const { data, update } = useUser();
  return (
    <select
      aria-label={id ? "Replace business" : "Add a business"}
      value=""
      onChange={(e) => {
        const n = +e.target.value;
        if (n) {
          track("comparison_started");
          update({
            compare: id
              ? data.compare.map((i) => (i === id ? n : i))
              : [...data.compare, n],
          });
        }
      }}
    >
      <option value="">{id ? "Replace" : "Add a business"}</option>
      {inventory
        .filter((b) => !data.compare.includes(b.id))
        .map((b) => (
          <option key={b.id} value={b.id}>
            {b.title} · {b.place}
          </option>
        ))}
    </select>
  );
}
export function ComparePage() {
  const { data, toggle } = useUser(),
    [diff, set] = useState(false),
    items = data.compare.map(byId);
  const rows = items.map((b) => {
    const a = acquire(b.price, b.sde)!;
    return {
      "Asking price": usd(b.price),
      "Annual sales": usd(b.revenue),
      "Owner earnings": usd(b.sde),
      EBITDA: usd(b.ebitda),
      "SDE margin": ((100 * b.sde) / b.revenue).toFixed(1) + "%",
      "Price / SDE": b.multiple.toFixed(2) + "x",
      "Sales growth": b.growthRate.toFixed(1) + "%",
      Employees: b.staff,
      Established: b.year,
      "Owner hours / week": b.hours,
      "Recurring revenue": b.recurring + "%",
      Property: b.prop ? "Included" : "Excluded",
      Equipment: b.assets,
      "Seller financing": b.finance ? "Yes" : "Not listed",
      "Initial cash": usd(a.initial),
      "Monthly payment": usd(a.payment),
      "Annual cash after debt": usd(a.annual),
      Financials: "Demo only",
      Training: b.training + " weeks",
    };
  });
  return (
    <main className="wrap page">
      <h1>Compare businesses</h1>
      <p>
        Choose up to four businesses. Financing assumes 25% down, a 10-year loan
        at 9% and no additional costs.
      </p>
      <div className="between">
        {items.length < 4 && (
          <div className="add">
            <Add />
          </div>
        )}
        <label className="check">
          <input type="checkbox" checked={diff} onChange={() => set(!diff)} />
          Show differences only
        </label>
      </div>
      {items.length ? (
        <div className="scroll">
          <table className="comparison">
            <thead>
              <tr>
                <th>Demo listings</th>
                {items.map((b) => (
                  <th key={b.id}>
                    <button onClick={() => toggle("compare", b.id)}>
                      Remove ×
                    </button>
                    <a href={detailUrl(b)}>
                      <img alt="" src={b.photos[0]} />
                      {b.title}
                      <div className="muted">{b.place}</div>
                    </a>
                    <Add id={b.id} />
                    <a className="link" href={detailUrl(b) + "?contact=1"}>
                      Contact seller →
                    </a>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(Object.keys(rows[0]) as (keyof (typeof rows)[0])[])
                .filter((k) => !diff || new Set(rows.map((r) => r[k])).size > 1)
                .map((k) => (
                  <tr key={k}>
                    <td>{k}</td>
                    {rows.map((r, i) => (
                      <td key={i}>{r[k]}</td>
                    ))}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      ) : (
        <>
          <IndustryArt industry="Compare" />
          <Heading title="Explore businesses" href="/businesses" />
          <Grid items={inventory.slice(0, 4)} />
        </>
      )}
    </main>
  );
}
function Settings({ login = false }: { login?: boolean }) {
  const { data, update, notify } = useUser(),
    [p, set] = useState(data.profile);
  function field(
    key: string,
    l: string,
    options?: Record<string, string>,
    type = "text",
  ) {
    const props = {
      value: p[key] || "",
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
        set({ ...p, [key]: e.target.value }),
    };
    return (
      <label>
        {l}
        {options ? (
          <select {...props}>
            <option value="">Any</option>
            {Object.entries(options).map(([v, name]) => (
              <option key={v} value={v}>
                {name}
              </option>
            ))}
          </select>
        ) : (
          <input
            {...props}
            required={key === "name"}
            type={type}
            min={0}
            maxLength={70}
          />
        )}
      </label>
    );
  }
  return (
    <form
      className="box"
      onSubmit={(e) => {
        e.preventDefault();
        update({ profile: p });
        if (login)
          track(p.role === "Seller" ? "seller_registered" : "buyer_registered");
        notify("Demo profile saved");
        if (login)
          setTimeout(
            () =>
              location.assign(
                p.role === "Seller" ? "/dashboard/listings" : "/dashboard",
              ),
            250,
          );
      }}
    >
      <h2>{login ? "Open a demo profile" : "Your preferences"}</h2>
      <p>
        No password or email needed. One local workspace per browser. Use sample
        information only.
      </p>
      <div className="fields">
        {field("name", "Display name")}
        {field("role", "I’m a", { Buyer: "Buyer", Seller: "Seller" })}
      </div>
      <details open={!login}>
        <summary>Optional buyer preferences</summary>
        <div className="fields">
          {field(
            "industry",
            "Industry",
            Object.fromEntries(groups.map((x) => [x, x])),
          )}
          {field("state", "State", states)}
          {field("budget", "Maximum price", undefined, "number")}
          {field("capital", "Available cash", undefined, "number")}
          {field("financing", "Financing preference")}
          {field("size", "Team size")}
          {field("time", "Acquisition timeline")}
          {field("hours", "Owner involvement")}
          {field("experience", "Operating experience")}
        </div>
        {[
          "Employees",
          "Customers",
          "Brand",
          "Local ownership",
          "Management",
          "Family involvement",
        ].map((x) => (
          <label key={x} className="check">
            <input
              type="checkbox"
              checked={p[x] === "yes"}
              onChange={(e) =>
                set({ ...p, [x]: e.target.checked ? "yes" : "" })
              }
            />
            {x}
          </label>
        ))}
      </details>
      <div className="actions">
        <button className="primary">
          {login ? "Continue to dashboard" : "Save preferences"}
        </button>
        {login && <a href="/dashboard">Explore as guest</a>}
      </div>
    </form>
  );
}
const tabs: Form = {
  overview: "Buyer overview",
  listings: "My listing",
  saved: "Saved",
  searches: "Searches",
  messages: "Messages",
  inquiries: "Inquiries",
  documents: "Documents",
  acquisitions: "Acquisitions",
  subscription: "Plan",
  settings: "Settings",
};
export function Account({
  tab = "overview",
  login = false,
}: {
  tab?: string;
  login?: boolean;
}) {
  const { data: d, update, notify } = useUser(),
    p = d.profile,
    v = d.draft,
    isSeller = tab === "inquiries",
    plans = v.plan || "No plan selected";
  const docs = Object.entries(d.docs),
    jobs = Object.entries(d.stages);
  const [reply, set] = useState("");
  const recommendations = inventory.filter((b) => match(b, p));
  const empty = (text: string) => (
    <div className="box">
      <p>{text}</p>
      <a className="primary" href="/businesses">
        Explore businesses
      </a>
    </div>
  );
  const priorities = (v.continuity || "").split("|").filter(Boolean);
  if (login)
    return (
      <main className="wrap page narrow">
        <Settings login />
      </main>
    );
  return (
    <main className="wrap page account">
      <div className="between">
        <h1>{tabs[tab] || "Dashboard"}</h1>
        <small>Demo workspace · This browser only</small>
      </div>
      <div className="actions tabs">
        {Object.entries(tabs).map(([key, l]) => (
          <a
            href={"/dashboard/" + key}
            key={key}
            className={tab === key ? "primary" : ""}
          >
            {l}
          </a>
        ))}
        <a href="/compare">Compare</a>
      </div>
      {tab === "overview" && (
        <>
          <h2>{p.name ? "Welcome, " + p.name : "Find the right business"}</h2>
          <p>
            {d.saved.length} saved · {jobs.length} tracked · {docs.length}{" "}
            document requests
          </p>
          <a className="primary" href="/dashboard/settings">
            Set buying preferences
          </a>
          <Heading title="Businesses to explore" href="/businesses" />
          <p>
            {p.industry || p.state || p.budget
              ? "Filtered by your industry, state and budget."
              : "Start with these featured businesses."}
          </p>
          <Grid items={recommendations.slice(0, 4)} />
          {d.recent.length > 0 && (
            <>
              <Heading title="Recently viewed" />
              <Grid items={d.recent.slice(0, 4).map(byId)} />
            </>
          )}
        </>
      )}
      {tab === "settings" && (
        <div className="narrow">
          <Settings />
          <button
            className="secondary"
            onClick={() => {
              if (confirm("Delete all local demo data, including drafts?")) {
                localStorage.removeItem("dealovr-us-v1");
                localStorage.removeItem("dealovr-events-v1");
                location.assign("/");
              }
            }}
          >
            Reset demo workspace
          </button>
        </div>
      )}
      {tab === "saved" && <Grid items={d.saved.map(byId)} />}
      {tab === "listings" && (
        <div className="narrow">
          {v.title ? (
            <div className="box">
              <h2>{v.title}</h2>
              <Rows
                rows={{
                  Status: v.status || "Draft",
                  Price: usd(+v.price),
                  Plan: plans,
                  Visibility: "Private demo",
                }}
              />
              <div className="actions">
                <a className="primary" href="/create-listing?edit=1">
                  Edit listing
                </a>
                {["Paused", "Sold", "In review"].map((s) => (
                  <button
                    key={s}
                    onClick={() => update({ draft: { ...v, status: s } })}
                  >
                    {s === "Sold"
                      ? "Mark sold"
                      : s === "Paused"
                        ? "Pause"
                        : "Submit for review"}
                  </button>
                ))}
              </div>
              <Heading title="Buyer fit" />
              <p>
                No verified buyers in this demo. Compare your saved buyer
                profile with your listing below.
              </p>
              <Rows
                rows={{
                  Budget: !+p.budget
                    ? "Unspecified"
                    : +p.budget >= +v.price
                      ? "Within budget"
                      : "Below asking price",
                  Industry:
                    p.industry === v.industry ? "Matches" : "No exact match",
                  Location:
                    p.state && p.state === v.state ? "Matches" : "No match",
                  Continuity:
                    priorities.filter((x) => p[x]).join(", ") ||
                    "No shared preferences",
                }}
              />
            </div>
          ) : (
            <div className="box">
              <h2>Start with a free estimate</h2>
              <p>
                See what a sale could mean for you before you draft a listing.
              </p>
              <a className="primary" href="/sell">
                Value my business
              </a>
            </div>
          )}
          <p>
            Preview listings never go public. No buyer activity is recorded for
            private drafts.
          </p>
        </div>
      )}
      {tab === "subscription" && (
        <div className="box">
          <h2>{plans}</h2>
          <p>Simulation only. You won’t be charged.</p>
          <div className="actions">
            <a href="/pricing" className="primary">
              Review plans
            </a>
            {v.plan && (
              <button
                onClick={() =>
                  update({ draft: { ...v, plan: "", status: "Paused" } })
                }
              >
                Cancel demo plan
              </button>
            )}
          </div>
        </div>
      )}
      {tab === "searches" &&
        (d.searches.length
          ? d.searches.map((url) => (
              <div key={url} className="maprow between">
                <a href={url}>
                  {Array.from(new URLSearchParams(url.split("?")[1]))
                    .map(([k, v]) => k + " " + v)
                    .join(" · ") || "All businesses"}
                </a>
                <button
                  onClick={() =>
                    update({ searches: d.searches.filter((s) => s !== url) })
                  }
                >
                  Remove
                </button>
              </div>
            ))
          : empty(
              "Save a search from the catalog to run it here. Email alerts are disabled.",
            ))}
      {(tab === "messages" || isSeller) &&
        (d.messages.length ? (
          <>
            <p>
              Practice both sides of the conversation. Replies stay on this
              device.
            </p>
            {[...new Set(d.messages.map((m) => m.id))].map((id) => (
              <section key={id}>
                <h3>{byId(id).title}</h3>
                {d.messages
                  .filter((m) => m.id === id)
                  .map((m, i) => (
                    <p key={i}>{m.text}</p>
                  ))}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    update({
                      messages: [
                        ...d.messages,
                        {
                          id,
                          text: (isSeller ? "Seller" : "Buyer") + " · " + reply,
                        },
                      ],
                    });
                    set("");
                    notify("Reply added to this device");
                  }}
                >
                  <label>
                    Reply as {isSeller ? "seller" : "buyer"}
                    <textarea
                      required
                      value={reply}
                      onChange={(e) => set(e.target.value)}
                    />
                  </label>
                  <button className="secondary">Save reply</button>
                </form>
              </section>
            ))}
          </>
        ) : (
          empty(
            "Open a demo listing and contact the seller to start a conversation.",
          )
        ))}
      {tab === "documents" &&
        (docs.length ? (
          <>
            <p>
              Simulate each role below. No legal agreements, personal documents
              or actual permissions are created.
            </p>
            {docs.map(([id, status]) => {
              const b = byId(+id),
                next = (
                  {
                    Requested: "NDA ready",
                    "NDA ready": "Signed",
                    Signed: "Granted",
                    Granted: "Revoked",
                    Revoked: "Requested",
                  } as Form
                )[status];
              return (
                <section key={id}>
                  <h3>
                    {b.title} · {status}
                  </h3>
                  <p>
                    {status === "NDA ready"
                      ? "Sample confidentiality agreement. I agree to use the information only to review this business."
                      : status === "Granted"
                        ? "Sample earnings statement"
                        : "Sample financial records"}
                  </p>
                  {status === "Granted" && (
                    <Rows
                      rows={{
                        Sales: usd(b.revenue),
                        EBITDA: usd(b.ebitda),
                        "Net income": usd(b.net),
                      }}
                    />
                  )}
                  <button
                    className="primary"
                    onClick={() =>
                      update({
                        docs: { ...d.docs, [id]: next },
                        stages:
                          next === "Signed"
                            ? { ...d.stages, [id]: "NDA completed" }
                            : d.stages,
                      })
                    }
                  >
                    {
                      {
                        Requested: "Seller · Approve request",
                        "NDA ready": "Buyer · Sign sample NDA",
                        Signed: "Seller · Grant access",
                        Granted: "Seller · Revoke access",
                        Revoked: "Buyer · Request again",
                      }[status]
                    }
                  </button>
                </section>
              );
            })}
          </>
        ) : (
          empty(
            "Request financial information on a listing to try the document room.",
          )
        ))}
      {tab === "acquisitions" &&
        (jobs.length
          ? jobs.map(([id, stage]) => (
              <div key={id} className="between maprow">
                <a href={detailUrl(byId(+id))}>{byId(+id).title}</a>
                <label>
                  Stage
                  <select
                    value={stage}
                    onChange={(e) => {
                      track("acquisition_progress");
                      update({ stages: { ...d.stages, [id]: e.target.value } });
                    }}
                  >
                    {pipeline.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
              </div>
            ))
          : empty("Track a listing from its business page."))}
    </main>
  );
}
