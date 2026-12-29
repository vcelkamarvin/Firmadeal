"use client";
import { useState } from "react";
import { ArrowRight, Search, ArrowUpRight } from "lucide-react";
import { usd } from "../../core/data";
import { rates } from "../../core/market";
import { industryPath, sectors } from "../../core/industries";
import { useUser } from "../state";
import { draftFrom } from "../seller";
import { track } from "../analytics";

export function IndustryCalculator({
  industry,
  example,
  state,
}: {
  industry: string;
  example: number;
  state?: string;
}) {
  const { data, ready, saveBeforeNavigation } = useUser();
  const [value, setValue] = useState("");
  const sde = Number(value);
  const rate = rates[industry];
  const price = Math.round(
    ((sde || example) * Math.round(rate.multiple * 100)) / 100,
  );
  const invalid = !!value && (sde <= 0 || price > 99999999999);
  const draft = data.draft.step;
  return (
    <form
      className="igCalc"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ready || !sde || invalid) return;
        if (
          draft &&
          !confirm(
            "Replace your saved draft and photos with this new draft? Cancel to keep your existing listing.",
          )
        )
          return;
        if (
          !saveBeforeNavigation({
            draft: draftFrom({
              industry,
              sde: String(sde),
              ...(state ? { state } : {}),
            }),
            photos: [],
          })
        )
          return;
        track("listing_draft_started");
        window.location.assign("/create-listing");
      }}
    >
      <label htmlFor="guide-sde">Annual owner earnings (SDE)</label>
      <div className="igInput">
        <span>$</span>
        <input
          id="guide-sde"
          inputMode="numeric"
          required
          autoComplete="off"
          placeholder={example.toLocaleString("en-US")}
          value={value}
          onChange={(e) => {
            const clean = e.target.value.replace(/[$,\s]/g, "");
            if (!/^\d{0,11}$/.test(clean)) return;
            if (!value && clean) track("valuation_started");
            setValue(clean);
          }}
          onBlur={() => {
            if (sde && !invalid) track("valuation_completed");
          }}
        />
        <button
          type="button"
          onClick={() => {
            setValue(value ? "" : String(example));
            if (!value) track("valuation_started");
          }}
        >
          {value ? "Clear" : "Use example"}
        </button>
      </div>
      <div aria-live="polite">
        {invalid ? (
          <p role="alert">
            Enter positive annual earnings for a value below $100 billion.
          </p>
        ) : (
          <>
            <small>
              {value ? "Estimated value" : "Illustrative value"} ·{" "}
              {usd(sde || example)} × {rate.multiple.toFixed(2)}
            </small>
            <strong>{usd(price)}</strong>
          </>
        )}
      </div>
      <button
        type={value ? "submit" : "button"}
        onClick={() => {
          if (!value) document.getElementById("guide-sde")?.focus();
        }}
        className="primary"
        disabled={!ready || invalid}
      >
        {value ? "Create my private draft" : "Enter my earnings"}{" "}
        <ArrowRight size={18} />
      </button>
      {draft ? (
        <a
          href={draft === "5" ? "/dashboard/listings" : "/create-listing"}
          className="link"
        >
          Return to my listing →
        </a>
      ) : (
        <small>Free private draft · No sales commission</small>
      )}
    </form>
  );
}

export function MarketTable() {
  const [query, filter] = useState(""),
    [sort, order] = useState("alpha");
  const filtered = sectors
    .filter((x) => x.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) =>
      sort === "multiple"
        ? rates[b].multiple - rates[a].multiple
        : sort === "days"
          ? rates[a].days - rates[b].days
          : sort === "sales"
            ? rates[b].sales - rates[a].sales
            : a.localeCompare(b, "en-US"),
    );
  return (
    <>
      <div className="igFilter">
        <label>
          <Search size={18} />
          <input
            aria-label="Search industries"
            type="search"
            placeholder="Find an industry"
            value={query}
            onChange={(e) => filter(e.target.value)}
          />
        </label>
        <select
          aria-label="Sort industries"
          value={sort}
          onChange={(e) => order(e.target.value)}
        >
          <option value="alpha">Industry A–Z</option>
          <option value="multiple">Highest multiple</option>
          <option value="days">Shortest time on market</option>
          <option value="sales">Most reported sales</option>
        </select>
      </div>
      <div className="igTable">
        <div>
          <span>Industry</span>
          <span>Avg. multiple</span>
          <span>Median days</span>
          <span>Sales</span>
        </div>
        {filtered.map((x) => (
          <a href={industryPath(x)} key={x}>
            <b>{x}</b>
            <strong>{rates[x].multiple.toFixed(2)}×</strong>
            <span>{rates[x].days}</span>
            <span>{rates[x].sales.toLocaleString("en-US")}</span>
            <ArrowUpRight size={18} />
          </a>
        ))}
        {!filtered.length &&
          !"pool maintenance route service".includes(
            query.trim().toLowerCase(),
          ) && (
            <p>
              No match.{" "}
              <button className="link" type="button" onClick={() => filter("")}>
                Show all industries
              </button>
            </p>
          )}
      </div>
      {"pool maintenance route service".includes(
        query.trim().toLowerCase(),
      ) && (
        <a className="poolLink" href="/industries/pool-maintenance">
          <b>Pool maintenance</b> <span>Calculate route revenue →</span>
        </a>
      )}
    </>
  );
}
