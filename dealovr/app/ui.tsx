"use client";
import { industryPath, sectors } from "../core/industries";
import { track } from "./analytics";
import { useState, useEffect } from "react";
import {
  Bookmark,
  MessageCircle,
  Menu,
  X,
  ChevronDown,
  Scale,
  ArrowRight,
} from "lucide-react";
import { Session, useSession, useUser, Form } from "./state";
import { PublicPage } from "./marketplace";
import type { Card } from "../core/publishing";
import { Catalog } from "./catalog";
import { MarketHome } from "./market-home";
import "./market-home.css";
import { Detail, Calc } from "./detail";
import { IndustryArt, Steps } from "./steps";
import { Grid, Heading } from "./cards";
import {
  inventory,
  states,
  slug,
  groups,
  collections,
  categoryUrl,
  budget,
  budgets,
  priceLink,
  cityUrl,
  stateUrl,
  byId,
  cats,
} from "../core/data";
import { LenderDirectory } from "./seller";
import { SharedPreview } from "./sharing";
import { Extra } from "./extra";
import photos from "../core/photos.json";
const buy = [
  ["All businesses", "/businesses"],
  ["New listings", "/new"],
  ["Featured businesses", "/featured"],
  ["Compare", "/compare"],
  ["Saved businesses", "/saved"],
];
const popular = Object.keys(states)
  .slice(0, 8)
  .map((s) => [states[s], stateUrl(s)]);
const cities = [
  ...new Map(inventory.map((b) => [b.place, [b.place, cityUrl(b)]])).values(),
];
const ranges = budgets.map((_, i) => [budget(i), priceLink(i)]);
const industries = groups.map((c) => [c, categoryUrl(c)]);
const curated = collections.map((c) => [c, "/collections/" + slug(c)]);
const menus = [
  [
    "Categories",
    ["Industry valuation guides", "/industries"],
    ["All industries", "/categories"],
    ...industries,
  ],
  [
    "Locations",
    ["State & city market guides", "/locations"],
    ...popular,
    ...cities.slice(0, 12),
  ],
] as [string, ...string[][]][];
const footer: Record<string, string[][]> = {
  "Buy a business": [
    ["Set buying preferences", "/login?intent=buy"],
    ...buy,
    ["Buying guides", "/resources"],
  ],
  "Sell a business": [
    ["Sell your business", "/sell"],
    ["Free valuation", "/valuation"],
    ["Create a listing", "/create-listing"],
    ["Pricing", "/pricing"],
  ],
  Discover: [...curated.slice(3, 5), ...ranges.slice(0, 3)],
  Browse: [
    ["Industries", "/categories"],
    ["State & city markets", "/locations"],
    ["Messages", "/dashboard/messages"],
  ],
  Services: [
    ["All services", "/services"],
    ["Financing", "/financing"],
  ],
  Resources: [
    ["Industry valuation guides", "/industries"],
    ["Buying guides", "/resources"],
    ["How it works", "/how-it-works"],
  ],
  Company: [
    ["About", "/about"],
    ["Contact", "/contact"],
  ],
  Legal: [
    ["Privacy", "/privacy"],
    ["Terms", "/terms"],
  ],
};
function Links({ items }: { items: string[][] }) {
  return (
    <div className="links">
      {items.map(([t, h]) => (
        <a href={h} key={h}>
          {t}
        </a>
      ))}
    </div>
  );
}
function Header() {
  const [menu, show] = useState(-1),
    [mobile, toggle] = useState(false),
    { data } = useUser();
  const sellHref = data.draft.step
    ? data.draft.step === "5"
      ? "/dashboard/listings"
      : "/create-listing"
    : "/#owner-calculator";
  const sellLabel = data.draft.step
    ? data.draft.step === "5"
      ? "My listing"
      : "Resume listing"
    : "Sell your business";
  return (
    <header
      className="marketHeader"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          show(-1);
          toggle(false);
        }
      }}
    >
      <div className="wrap between">
        <a href="/">
          <img className="logo" src="/wordmark.svg" alt="Dealovr" />
        </a>
        <nav aria-label="Main" className={mobile ? "open" : ""}>
          <a href="/businesses">Browse businesses</a>
          <a href="/valuation">Valuation</a>
          {menus.map(([title, ...items], i) => (
            <div key={title}>
              <button
                aria-expanded={menu === i}
                onClick={() => show(menu === i ? -1 : i)}
              >
                {title}
                <ChevronDown size={14} />
              </button>
              {menu === i && (
                <div className="mega">
                  <Links items={items} />
                </div>
              )}
            </div>
          ))}
          <a className="mobile" href="/how-it-works">
            How it works
          </a>
          <a href="/pricing">Pricing</a>
          <a className="mobile" href="/dashboard">
            Dashboard
          </a>
          <a className="mobile primary" href={sellHref}>
            {sellLabel}
          </a>
        </nav>
        <div className="actions">
          <a
            href="/saved"
            aria-label="Saved businesses"
            className="line navSaved"
          >
            <Bookmark size={18} />
            <span>Saved</span>
            {data.saved.length || ""}
          </a>
          <a
            href="/dashboard/messages"
            className="line"
            aria-label="Messages"
            title="Messages"
          >
            <MessageCircle size={19} />
          </a>
          <a
            href={
              data.draft.step
                ? "/dashboard/listings"
                : data.profile.name || data.profile.role
                  ? "/dashboard"
                  : "/login"
            }
          >
            {data.profile.name || data.profile.role || data.draft.step
              ? "Dashboard"
              : "Get started"}
          </a>
          <a className="primary desktop" href={sellHref}>
            {sellLabel} <ArrowRight size={17} />
          </a>
          <button
            aria-label="Menu"
            aria-expanded={mobile}
            className="mobile"
            onClick={() => {
              show(-1);
              toggle(!mobile);
            }}
          >
            {mobile ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {menu >= 0 && (
        <button
          className="backdrop"
          aria-label="Close menu"
          onClick={() => show(-1)}
        />
      )}
    </header>
  );
}
function Tiles({ location = false }) {
  return (
    <div className="grid tiles">
      {(location
        ? popular
        : cats.slice(0, 8).map((c) => [c, categoryUrl(c)])
      ).map(([name, url], i) => {
        const items = inventory.filter((b) =>
          location ? states[b.state] === name : b.cat === name,
        );
        return (
          <a key={url} href={url}>
            <img
              loading="lazy"
              src={
                location
                  ? photos[i + 28][0] || items[0].photos[1]
                  : items[0].photos[1]
              }
              alt=""
            />
            <div className="between">
              <b>{name}</b>
              <small>{items.length} listings</small>
            </div>
          </a>
        );
      })}
    </div>
  );
}
function Content({ path, query }: { path: string[]; query: Form }) {
  const [route, name] = path,
    { data } = useUser();
  if (route === "preview") return <SharedPreview />;
  if (!route)
    return (
      <main className="marketLanding">
        <MarketHome />
        <div className="wrap marketRelated">
          <section className="guideShelf">
            <div className="between">
              <h2>Valuation guides by industry</h2>
              <a href="/industries" className="link">
                All {sectors.length} valuation guides →
              </a>
            </div>
            <div>
              {["Cleaning", "HVAC", "Laundromats", "Coffee shops"].map((x) => (
                <a key={x} href={industryPath(x)}>
                  <IndustryArt industry={x} />
                  <b>{x}</b>
                  <ArrowRight size={17} />
                </a>
              ))}
            </div>
          </section>
          <Steps
            seller
            valuationHref="#estimate"
            draftHref={
              data.draft.step
                ? data.draft.step === "5"
                  ? "/dashboard/listings"
                  : "/create-listing"
                : "#owner-calculator"
            }
          />
          <div className="draftLink">
            <a
              className="primary"
              href={data.draft.step ? "/create-listing" : "#owner-calculator"}
            >
              {data.draft.step
                ? "Continue my listing"
                : "Get my free valuation ↑"}
            </a>
            <a className="link" href="/pricing">
              See listing fees
            </a>
          </div>
        </div>
      </main>
    );
  if (route === "businesses" && name) {
    const b = inventory.find((b) => b.slug === name);
    if (b) return <Detail b={b} />;
  }
  if (["categories", "locations"].includes(route) && !name)
    return (
      <main className="wrap page">
        <h1>Browse by {route === "categories" ? "industry" : "location"}</h1>
        {route === "categories" && (
          <a className="link" href="/industries">
            Compare valuation multiples by industry →
          </a>
        )}
        {route === "categories" ? (
          <div className="grid tiles">
            {cats.map((c) => (
              <a key={c} href={categoryUrl(c)}>
                <IndustryArt industry={c} />
                <h3>{c}</h3>
              </a>
            ))}
          </div>
        ) : (
          <Tiles location />
        )}
        <Heading
          title={route === "categories" ? "All industries" : "All states"}
        />
        <Links
          items={
            route === "categories"
              ? industries
              : Object.keys(states).map((s) => [states[s], stateUrl(s)])
          }
        />
        {route === "locations" && (
          <>
            <Heading title="Cities" />
            <Links items={cities} />
          </>
        )}
      </main>
    );
  if (
    [
      "businesses",
      "new",
      "featured",
      "states",
      "cities",
      "categories",
      "collections",
      "businesses-for-sale",
    ].includes(route)
  )
    return <Catalog path={path} query={query} />;
  if (route === "saved")
    return (
      <main className="page wrap">
        <h1>Saved businesses</h1>
        {!data.saved.length && <IndustryArt industry="Saved" />}
        {data.saved.length ? (
          <Grid items={data.saved.map(byId)} />
        ) : (
          <p>
            Tap the bookmark on a business to save it here.{" "}
            <a className="link" href="/businesses">
              Explore all businesses →
            </a>
          </p>
        )}
        {data.recent.length > 0 && (
          <>
            <Heading title="Recently viewed" />
            <Grid items={data.recent.map(byId)} />
          </>
        )}
      </main>
    );
  if (route === "financing")
    return (
      <main className="wrap narrow">
        <h1>Finance a business purchase</h1>
        <Calc />
        <LenderDirectory />
      </main>
    );
  return <Extra route={route} name={name} />;
}
export function LocalCatalog({ path, query }: { path: string[]; query: Form }) {
  return <Catalog path={path} query={query} embedded />;
}
export default function App(props: {
  path: string[];
  query: Form;
  listing?: Card;
  children?: React.ReactNode;
}) {
  const session = useSession();
  const [route, name] = props.path;
  useEffect(() => {
    const event =
      route === "businesses" && name
        ? "listing_viewed"
        : (
            {
              home: "homepage_viewed",
              businesses: "marketplace_searched",
              sell: "seller_page_viewed",
              pricing: "pricing_viewed",
            } as Form
          )[route || "home"];
    if (event) track(event);
    if (!route || route === "valuation" || route === "create-listing")
      track("seller_page_viewed");
  }, [route, name]);
  return (
    <Session.Provider value={session}>
      <Header />
      {props.children ??
        (props.listing ? (
          <PublicPage card={props.listing} />
        ) : (
          <Content {...props} />
        ))}
      <footer className="marketFooter">
        <div className="wrap">
          <div className="grid">
            {Object.entries(footer).map(([title, items]) => (
              <div key={title}>
                <b>{title}</b>
                {items.map(([t, url]) => (
                  <a key={url} href={url}>
                    {t}
                  </a>
                ))}
              </div>
            ))}
          </div>
          <div className="marketSignature">
            <a href="/">
              <img className="logo" src="/wordmark.svg" alt="Dealovr" />
            </a>
            <span>© 2026 Dealovr by Firmadeal · US marketplace</span>
            <a href="/contact">
              Contact us <ArrowRight size={15} />
            </a>
          </div>
        </div>
      </footer>
      {session.note && (
        <div role="status" className="toast">
          {session.note}
        </div>
      )}
      {session.data.compare.length > 0 &&
        ![
          "compare",
          "create-listing",
          "valuation",
          "sell",
          "preview",
          "dashboard",
        ].includes(props.path[0]) && (
          <a href="/compare" className="primary float">
            <Scale size={18} />
            Compare ({session.data.compare.length}) <ArrowRight size={17} />
          </a>
        )}
    </Session.Provider>
  );
}
