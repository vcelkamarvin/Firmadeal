import {
  reachStorageKey,
  Subscription,
  PublicationControls,
  PublicationPanel,
  ContinueToPlan,
  useBilling,
} from "./billing";
import { ShareDraft, SharedLinks } from "./sharing";
import { ArrowRight, Store, Search, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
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
    (!p.industry ||
      [b.sub, b.cat].includes(p.industry) ||
      (p.industry === "Franchises" && b.tags.includes("Franchise"))) &&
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
                <th>Sample listings</th>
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
                      Ask Dealovr →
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
function Welcome() {
  const { data, saveBeforeNavigation } = useUser();
  const [buyer, choose] = useState(false),
    [prefs, set] = useState<Form>(data.profile);
  const question = useRef<HTMLHeadingElement>(null);
  const changed = useRef(false);
  useEffect(() => {
    if (new URLSearchParams(location.search).get("intent") === "buy") choose(true);
  }, []);
  useEffect(() => {
    if (changed.current) question.current?.focus();
    changed.current = false;
  }, [buyer]);
  const matched = inventory.filter((b) => match(b, prefs));
  const url =
    "/businesses?" +
    new URLSearchParams({
      cat: prefs.industry || "",
      where: prefs.state || "",
      max: prefs.budget || "",
    });
  return (
    <main className="wrap page narrow welcome">
      <div
        className="welcomeSteps"
        aria-label={buyer ? "Step 2 of 2" : "Step 1 of 2"}
      >
        {buyer && (
          <button
            className="link"
            onClick={() => {
              changed.current = true;
              choose(false);
            }}
          >
            ← Back
          </button>
        )}
        <span>{buyer ? "2" : "1"} of 2</span>
        <div aria-hidden="true">
          <i />
          <i data-active={buyer} />
        </div>
      </div>
      <h1 tabIndex={-1} ref={question}>
        {buyer ? (
          <>
            What’s <em>your budget?</em>
          </>
        ) : (
          <>
            What’s your <em>next move?</em>
          </>
        )}
      </h1>
      {!buyer ? (
        <div className="welcomeChoices">
          <a
            className="pathChoice"
            href={data.draft.step ? "/create-listing" : "/sell"}
          >
            <Store />
            <div>
              <b>Sell my business</b>
              <small>
                {data.draft.step
                  ? "Continue my listing"
                  : "Estimate a price. Start a private draft."}
              </small>
            </div>
            <ArrowRight />
          </a>
          <button
            className="pathChoice"
            onClick={() => {
              changed.current = true;
              choose(true);
            }}
          >
            <Search />
            <div>
              <b>Buy a business</b>
              <small>Filter by location and budget.</small>
            </div>
            <ArrowRight />
          </button>
          <a href="/businesses" className="link">
            Browse all listings →
          </a>
        </div>
      ) : (
        <>
          <form
            className="box"
            onSubmit={(e) => {
              e.preventDefault();
              if (
                matched.length > 0 &&
                saveBeforeNavigation({ profile: { ...prefs, role: "Buyer" } })
              ) {
                track("buyer_preferences_set");
                location.assign(url);
              }
            }}
          >
            <label>
              Industry
              <select
                value={prefs.industry || ""}
                onChange={(e) => set({ ...prefs, industry: e.target.value })}
              >
                <option value="">All industries</option>
                {groups.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <div className="fields">
              <label>
                State
                <select
                  value={prefs.state || ""}
                  onChange={(e) => set({ ...prefs, state: e.target.value })}
                >
                  <option value="">Any state</option>
                  {Object.entries(states).map(([v, n]) => (
                    <option value={v} key={v}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Max price ($)
                <input
                  inputMode="numeric"
                  min="1"
                  type="number"
                  placeholder="Any price"
                  value={prefs.budget || ""}
                  onChange={(e) => set({ ...prefs, budget: e.target.value })}
                />
              </label>
            </div>
            <div
              className="budgetChoices"
              role="group"
              aria-label="Set a maximum price"
            >
              {[100000, 250000, 500000, 1000000].map((amount) => (
                <button
                  key={amount}
                  type="button"
                  aria-pressed={prefs.budget === String(amount)}
                  onClick={() =>
                    set({
                      ...prefs,
                      budget:
                        prefs.budget === String(amount) ? "" : String(amount),
                    })
                  }
                >
                  {usd(amount)}
                </button>
              ))}
            </div>
            {matched.length ? (
              <button className="primary">
                Show {matched.length}{" "}
                {matched.length === 1 ? "business" : "businesses"}{" "}
                <ArrowRight size={17} />
              </button>
            ) : (
              <p>
                No matches.{" "}
                <button
                  type="button"
                  className="link"
                  onClick={() =>
                    set({ ...prefs, state: "", industry: "", budget: "" })
                  }
                >
                  Clear filters
                </button>
              </p>
            )}
            <small>Preferences stay in this browser.</small>
          </form>
        </>
      )}
    </main>
  );
}
function Settings() {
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
        notify("Preferences saved on this device");
      }}
    >
      <h2>Your preferences</h2>
      <small>Stored in this browser. Use sample information.</small>
      <div className="fields">
        {field("name", "Display name")}
        {field("role", "I’m a", { Buyer: "Buyer", Seller: "Seller" })}
      </div>
      <details open>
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
        <button className="primary">Save preferences</button>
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
  const { data: d, update, notify, ready } = useUser(),
    p = d.profile,
    v = d.draft,
    isSeller = tab === "inquiries",
    billing = useBilling(tab === "listings" && ready && !login),
    demo = billing.info?.mode === "disabled" && !v.paidPlan,
    plan = billing.info?.active ? billing.info.plan : v.plan;
  const docs = Object.entries(d.docs),
    jobs = Object.entries(d.stages);
  const [replies, set] = useState<Form>({});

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
  if (!ready) return <main className="wrap page">Opening workspace…</main>;
  if (login) return <Welcome />;
  return (
    <main className="wrap page account">
      <div className="between">
        <h1>{tabs[tab] || "Dashboard"}</h1>
        <small>US marketplace</small>
      </div>
      <div className="actions tabs">
        {Object.entries(tabs)
          .sort(([a], [b]) => Number(b === tab) - Number(a === tab))
          .map(([key, l]) => (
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
              if (
                confirm(
                  "Delete local drafts and photos? This keeps published listings, shared links and subscriptions active.",
                )
              ) {
                localStorage.removeItem("dealovr-us-v1");
                localStorage.removeItem("dealovr-events-v1");
                localStorage.removeItem(reachStorageKey);
                location.assign("/");
              }
            }}
          >
            Reset local workspace
          </button>
        </div>
      )}
      {tab === "saved" && <Grid items={d.saved.map(byId)} />}
      {tab === "listings" && (
        <div className="narrow">
          <PublicationPanel billing={billing} />
          {v.title ? (
            <div className="box">
              <h2>{v.title}</h2>
              <Rows
                rows={{
                  Status: demo ? v.status || "Draft" : "Private draft",
                  Price: usd(+v.price),
                  [billing.info?.active ? "Active plan" : "Selected plan"]:
                    plan || "No plan selected",
                  ...(demo ? { Visibility: "Only on this device" } : {}),
                }}
              />
              <div className="actions">
                <ContinueToPlan billing={billing} />
                <a
                  className={demo ? "primary" : "secondary"}
                  href="/create-listing?edit=1"
                >
                  Edit listing
                </a>
                <a className="secondary" href="/dashboard/subscription">
                  Manage plan
                </a>
                {demo &&
                  ["Paused", "Sold", "In review"].map((s) => (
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
              {v.step === "5" && !billing.info?.active && (
                <ShareDraft draft={v} />
              )}
              {demo && (
                <details>
                  <summary>Check buyer fit</summary>
                  <p>
                    Compare your saved buyer profile with your listing below.
                  </p>
                  <Rows
                    rows={{
                      Budget: !+p.budget
                        ? "Unspecified"
                        : +p.budget >= +v.price
                          ? "Within budget"
                          : "Below asking price",
                      Industry:
                        p.industry === v.industry
                          ? "Matches"
                          : "No exact match",
                      Location:
                        p.state && p.state === v.state ? "Matches" : "No match",
                      Continuity:
                        priorities.filter((x) => p[x]).join(", ") ||
                        "No shared preferences",
                    }}
                  />
                </details>
              )}
            </div>
          ) : billing.info?.publication ? (
            <p>
              Your listing is saved. To change the details, edit the draft on
              your original device.
            </p>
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
            Private drafts stay on this device. Publish from an active plan to
            appear in search.
          </p>
        </div>
      )}
      {tab === "subscription" && <Subscription />}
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
      {(tab === "messages" || isSeller) && (
        <>
          <PublicationControls inbox />
          <SharedLinks />
          <div className="between">
            <h2>Your inquiries</h2>
            <a
              className="link"
              href={isSeller ? "/dashboard/messages" : "/dashboard/inquiries"}
            >
              Switch to {isSeller ? "buyer" : "seller"} view →
            </a>
          </div>
          {d.messages.length ? (
            <>
              <small>
                Copies stay on this device. The Dealovr team replies by email.
              </small>
              {[...new Set(d.messages.map((m) => m.id))].reverse().map((id) => {
                const b = byId(id),
                  reply = replies[id] || "";
                const sentToTeam = d.messages.some(
                  (m) => m.id === id && m.text.startsWith("Sent to Dealovr · "),
                );
                return (
                  <section className="demoThread" id={"demo-" + id} key={id}>
                    <a className="messageListing" href={detailUrl(b)}>
                      <img alt="" src={b.photos[0]} />
                      <div>
                        <b>{b.title}</b>
                        <small>
                          {b.place} · {usd(b.price)}
                        </small>
                      </div>
                    </a>
                    <div className="transcript">
                      {d.messages
                        .filter((m) => m.id === id)
                        .map((m, i) => {
                          const seller = m.text.startsWith("Seller · ");
                          return (
                            <div
                              key={i}
                              className={seller === isSeller ? "mine" : ""}
                            >
                              <small>
                                {m.text.startsWith("Sent to Dealovr · ")
                                  ? "Sent to Dealovr"
                                  : seller
                                    ? "Seller"
                                    : "Buyer"}
                              </small>
                              {m.text.replace(/^[^·]+ · /, "")}
                            </div>
                          );
                        })}
                    </div>
                    {sentToTeam ? (
                      <a className="link" href={detailUrl(b) + "?contact=1"}>
                        Send another inquiry →
                      </a>
                    ) : (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!reply.trim()) return;
                          update({
                            messages: [
                              ...d.messages,
                              {
                                id,
                                text:
                                  (isSeller ? "Seller" : "Buyer") +
                                  " · " +
                                  reply.trim(),
                              },
                            ],
                          });
                          set({ ...replies, [id]: "" });
                        }}
                      >
                        <label>
                          Reply as {isSeller ? "seller" : "buyer"}
                          <textarea
                            required
                            maxLength={1500}
                            value={reply}
                            onChange={(e) =>
                              set({ ...replies, [id]: e.target.value })
                            }
                          />
                        </label>
                        <button className="primary" disabled={!reply.trim()}>
                          <Send size={15} />
                          Save reply
                        </button>
                      </form>
                    )}
                  </section>
                );
              })}
            </>
          ) : (
            empty("Messages you save on sample listings appear here.")
          )}
        </>
      )}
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
