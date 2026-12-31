"use client";
import { useState, useRef } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  ChevronDown,
  MapPin,
  Search,
  SlidersHorizontal,
  BookOpen,
} from "lucide-react";
import { inventory, states, categoryUrl, cats, usd } from "../core/data";
import { rates, provenance } from "../core/market";
import { track } from "./analytics";
import { Expectations, plans } from "./billing";
import { Grid } from "./cards";
import { PublicListings } from "./marketplace";
import { draftFrom, lenders } from "./seller";
import { useUser } from "./state";

const markets = Object.entries(states).sort((a, b) =>
  a[1].localeCompare(b[1], "en-US"),
);
const sectors = Object.keys(rates).sort();
const featured = [
  ["Restaurants", "Cafés & bakeries"],
  ["Cleaning", "Local service routes"],
  ["Manufacturing", "Shops & factories"],
];
const logos: Record<string, string> = {
  "OakStar Bank": "oakmobile.svg",
  "Live Oak Bank": "liveoak.svg",
  "Byline Bank": "byline.png",
  "Ameris Bank": "ameris.png",
};
function Finder() {
  return (
    <div className="mhIntro">
      <a className="mhStatus" href="/locations">
        <i />
        Explore business markets in all 50 states
      </a>
      <h1>
        Buying a business?
        <br />
        <em>Don’t overpay.</em>
      </h1>
      <p>
        Enter owner earnings. Get a free valuation in seconds.
        <br />
        <a href="#listing-cost">
          Selling? See fees and estimated leads
          <ArrowRight size={16} aria-hidden="true" />
        </a>
      </p>
      <form className="searchbox mhFind" action="/businesses" role="search">
        <label>
          <Search size={18} />
          <input
            className="quickSearch"
            type="search"
            aria-label="Business or industry"
            name="q"
            placeholder="Business, industry or keyword"
          />
        </label>
        <label>
          <MapPin size={17} />
          <select aria-label="Location" name="where">
            <option value="">All locations</option>
            {markets.map(([code, name]) => (
              <option key={code} value={name}>
                {name}
              </option>
            ))}
          </select>
          <ChevronDown size={16} />
        </label>
        <button className="primary">
          Search <ArrowRight size={17} />
        </button>
      </form>
      <div className="mhChips">
        <a href="/businesses">
          Browse all <ArrowRight size={15} />
        </a>
        <a href={categoryUrl("HVAC")}>HVAC</a>
        <a href={categoryUrl("Restaurants")}>Restaurants</a>
        <a href="/businesses?where=Texas">Texas</a>
      </div>
    </div>
  );
}
function Slider({
  name,
  min,
  max,
  step,
  value,
  change,
}: {
  name: string;
  min: number;
  max: number;
  step: number;
  value: number;
  change: (n: number) => void;
}) {
  const pos = ((Math.min(max, Math.max(min, value)) - min) * 100) / (max - min);
  return (
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      aria-label={name}
      onChange={(e) => change(Number(e.target.value))}
      style={{ "--filled": pos + "%" } as React.CSSProperties}
    />
  );
}
function PriceCalculator() {
  const { data, ready, saveBeforeNavigation } = useUser();
  const [industry, setIndustry] = useState("Cleaning"),
    [sde, setSde] = useState("180000"),
    [override, setOverride] = useState<number | null>(null),
    [manual, setManual] = useState(false),
    [price, setPrice] = useState(""),
    [result, setResult] = useState(false);
  const started = useRef(false);
  const rate = rates[industry],
    multiple = override ?? rate?.multiple ?? 0;
  const custom = multiple !== rate?.multiple;
  const estimate = Math.round((Number(sde) * Math.round(multiple * 100)) / 100);
  function begin() {
    if (!started.current) {
      started.current = true;
      track("valuation_started");
    }
  }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!manual && !result) {
      begin();
      track("valuation_completed");
      setResult(true);
      return;
    }
    if (
      data.draft.step &&
      !confirm(
        "Replace your saved draft and photos with this new draft? Cancel to keep your existing listing.",
      )
    )
      return;
    if (manual) track("listing_draft_price_entered");
    const draft = draftFrom({
      industry,
      sde: manual ? "" : sde,
      ...(manual || custom
        ? { priceMode: "manual", price: manual ? price : String(estimate) }
        : {}),
    });
    if (!ready || !saveBeforeNavigation({ draft, photos: [] })) return;
    track("listing_draft_started");
    window.location.assign("/create-listing");
  }
  return (
    <section id="estimate" aria-labelledby="calcName">
      <form id="owner-calculator" className="mhCalc" onSubmit={submit}>
        <div className="mhCalcHead">
          <span>
            <Calculator size={19} />
          </span>
          <h2 id="calcName">{manual ? "Listing price" : "Business value"}</h2>
          <select
            aria-label="Business type"
            value={industry}
            onChange={(e) => {
              if (!manual) begin();
              setIndustry(e.target.value);
              setOverride(null);
            }}
          >
            {sectors.map((x) => (
              <option key={x}>{x}</option>
            ))}
            {manual && <option>Other</option>}
          </select>
        </div>
        {manual ? (
          <label className="mhManual">
            Asking price ($)
            <input
              inputMode="numeric"
              type="number"
              step={1}
              min={1}
              max={999999999}
              required
              value={price}
              placeholder="Enter your price"
              onChange={(e) => setPrice(e.target.value)}
            />
          </label>
        ) : (
          <>
            <div className="mhValue">
              <output aria-live="polite">{sde ? usd(estimate) : "—"}</output>
              <button
                type="button"
                onClick={() => {
                  begin();
                  setIndustry("Cleaning");
                  setSde("180000");
                  setOverride(null);
                  setResult(false);
                }}
              >
                Try an example
              </button>
            </div>
            <div className="mhMeasure">
              <label htmlFor="mhEarnings">Annual owner earnings</label>
              <span>
                $
                <input
                  aria-label="Annual owner earnings ($)"
                  id="mhEarnings"
                  inputMode="numeric"
                  type="text"
                  required
                  pattern="[0-9,]+"
                  value={sde ? Number(sde).toLocaleString("en-US") : ""}
                  onChange={(e) => {
                    const val = e.target.value.replace(/[$,\s]/g, "");
                    if (!/^\d{0,8}$/.test(val)) return;
                    begin();
                    setSde(Number(val) === 0 ? "" : val);
                  }}
                />
              </span>
            </div>
            <Slider
              min={5000}
              max={500000}
              step={5000}
              value={Number(sde)}
              name="Adjust annual earnings"
              change={(n) => {
                begin();
                setSde(String(n));
              }}
            />
            <div className="mhMeasure">
              {custom ? (
                <button type="button" onClick={() => setOverride(null)}>
                  Reset to industry average
                </button>
              ) : (
                <a href="/industries">Industry multiple</a>
              )}
              <span>{multiple.toFixed(2)}×</span>
            </div>
            <Slider
              min={1}
              max={6}
              step={0.01}
              value={multiple}
              name="Adjust earnings multiple"
              change={(n) => {
                begin();
                setOverride(n);
              }}
            />
            {result && (
              <div className="quote" aria-live="polite">
                <b>{usd(estimate)} estimate</b> ·{" "}
                {custom ? "Your multiple" : rate.sales + " sales"}
                <br />
                Median time on market · {rate.days} days
                <a href={provenance.source} target="_blank" rel="noreferrer">
                  BizBuySell · US {provenance.year} ↗
                </a>
              </div>
            )}
          </>
        )}
        <button
          type="submit"
          className="primary"
          disabled={!ready || (!manual && estimate <= 0)}
        >
          {manual || result
            ? "Create my private draft"
            : "Get my free valuation"}{" "}
          <ArrowRight size={16} />
        </button>
        <div className="mhCalcLinks">
          <button
            type="button"
            onClick={() => {
              if (industry === "Other") setIndustry("Cleaning");
              setManual(!manual);
              setResult(false);
              started.current = false;
              track(
                manual ? "valuation_selected" : "listing_draft_price_selected",
              );
            }}
          >
            {manual ? "Estimate my price instead" : "I know my asking price"}
          </button>
          {data.draft.step ? (
            <a
              href={
                data.draft.step === "5"
                  ? "/dashboard/listings"
                  : "/create-listing"
              }
            >
              {data.draft.step === "5" ? "My listing" : "Resume my draft"}
            </a>
          ) : (
            <a href="/valuation#sde-method">How it works</a>
          )}
        </div>
      </form>
    </section>
  );
}
function BankStrip() {
  const [start, shift] = useState(0);
  return (
    <section className="mhBanks" aria-label="Independent lender directory">
      <div className="wrap">
        <a className="mhFinance" href="/financing">
          Independent
          <br />
          lenders ↗
        </a>
        <button
          className="round"
          aria-label="Previous lender"
          onClick={() =>
            shift((n) => (n + lenders.length - 1) % lenders.length)
          }
        >
          <ArrowLeft />
        </button>
        <div className="bankLinks">
          {lenders.map((_, i) => {
            const [name, product, url] = lenders[(start + i) % lenders.length];
            return (
              <a
                key={name}
                href={url}
                title={product}
                target="_blank"
                rel="noreferrer"
              >
                {logos[name] ? (
                  <img src={"/lenders/" + logos[name]} alt={name} />
                ) : (
                  name
                )}
              </a>
            );
          })}
        </div>
        <button
          className="round"
          aria-label="Next lender"
          onClick={() => shift((n) => (n + 1) % lenders.length)}
        >
          <ArrowRight />
        </button>
      </div>
    </section>
  );
}
function Offers() {
  const [cat, setCat] = useState("All"),
    [limit, more] = useState(4);
  const matches = inventory.filter((b) => cat === "All" || cat === b.cat);
  function filter(x: string) {
    setCat(x);
    more(4);
    track("category_selected");
  }
  return (
    <section className="wrap mhOffers" id="browse">
      <div className="mhSectors rail">
        {featured.map(([x, desc]) => (
          <button
            key={x}
            aria-pressed={cat === x}
            onClick={() => filter(cat === x ? "All" : x)}
          >
            <img
              src={inventory
                .find((item) => item.cat === x)!
                .photos[0].replace("/photos/", "/small/")}
              alt=""
            />
            <span>
              <b>{x}</b>
              <small>{desc}</small>
            </span>
          </button>
        ))}
        <a href="/industries">
          <BookOpen size={25} />
          <span>
            <b>Valuation guides</b>
            <small>Explore all {sectors.length} industries →</small>
          </span>
        </a>
      </div>
      <div className="mhTop">
        <h2>Businesses for sale</h2>
        <a href={cat === "All" ? "/businesses" : categoryUrl(cat)}>
          View all <ArrowRight size={16} />
        </a>
        <label>
          <SlidersHorizontal size={16} />
          <select
            aria-label="Filter by industry"
            value={cat}
            onChange={(e) => filter(e.target.value)}
          >
            <option value="All">All industries</option>
            {cats.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <ChevronDown size={15} />
        </label>
      </div>
      <PublicListings home q={{ cat }} />
      <div className="mhSample">
        {matches.length} sample listings {cat === "All" ? "" : "· " + cat}{" "}
        <span>Explore asking prices and owner earnings.</span>
      </div>
      <Grid items={matches.slice(0, limit)} />
      {matches.length > limit && (
        <div className="showMore">
          <button className="secondary" onClick={() => more(limit + 4)}>
            Show more businesses <ChevronDown size={16} />
          </button>
        </div>
      )}
    </section>
  );
}
function ListingCost() {
  const {
    data: { draft },
  } = useUser();
  const published = draft.step === "5";
  return (
    <section
      className="wrap mhListingCost"
      id="listing-cost"
      aria-labelledby="listing-cost-title"
    >
      <div>
        <h2 id="listing-cost-title">List your business</h2>
        <div className="planPrice">
          <strong>{usd(plans[0].price)}</strong> / month
        </div>
        <p>One listing. Direct buyer inquiries. No sales commission.</p>
        <div className="mhPlanLinks">
          <a
            className="primary"
            href={published ? "/dashboard/listings" : "/create-listing"}
          >
            {published
              ? "My listing"
              : draft.step
                ? "Resume my draft"
                : "Start a free draft"}{" "}
            <ArrowRight size={16} aria-hidden="true" />
          </a>
          <a className="link" href="/pricing">
            Compare plans
          </a>
        </div>
      </div>
      <Expectations compact industry={draft.industry} />
    </section>
  );
}

export function MarketHome() {
  return (
    <>
      <div className="mhHero">
        <div className="wrap mhSplit">
          <Finder />
          <PriceCalculator />
        </div>
      </div>
      <BankStrip />
      <Offers />
      <ListingCost />
    </>
  );
}
