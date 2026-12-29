"use client";
import { useState } from "react";
import { Search } from "lucide-react";
import { IndustryCalculator } from "./industries/tools";
import { sectors, industryPath } from "../core/industries";
import { guides } from "../core/industry-guides";
import { rates } from "../core/market";

export function LocalValuation({
  code,
  initial,
}: {
  code: string;
  initial: string;
}) {
  const [industry, setIndustry] = useState(initial);
  const rate = rates[industry];
  return (
    <div className="lmTool">
      <label>
        Business type
        <select
          value={industry}
          onChange={(event) => setIndustry(event.target.value)}
        >
          {sectors
            .slice()
            .sort()
            .map((key) => (
              <option key={key}>{key}</option>
            ))}
        </select>
      </label>
      <IndustryCalculator
        industry={industry}
        example={guides[industry].earnings}
        state={code}
      />
      <small>
        US benchmark · {rate.sales} reported sales in 2025. The multiple is
        national. Your draft starts in {code}.
      </small>
      <a className="link" href={industryPath(industry)}>
        See the {industry.toLowerCase()} guide →
      </a>
    </div>
  );
}

type DirectoryRow = {
  name: string;
  code: string;
  path: string;
  count: string;
  cities: { name: string; path: string }[];
};
export function MarketDirectory({ rows }: { rows: DirectoryRow[] }) {
  const [filter, setFilter] = useState("");
  const q = filter.trim().toLowerCase();
  const found = rows.filter(
    (s) =>
      s.name.toLowerCase().includes(q) ||
      s.code.toLowerCase() === q ||
      s.cities.some((c) => c.name.toLowerCase().includes(q)),
  );
  return (
    <section className="wrap lmDirectory">
      <div className="lmSearch">
        <h2>Explore a market</h2>
        <label>
          <Search size={19} />
          <input
            aria-label="Find a state or city"
            type="search"
            placeholder="State, abbreviation or city"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </label>
      </div>
      {!found.length && (
        <p role="status">
          No match.{" "}
          <button className="link" onClick={() => setFilter("")}>
            Show all markets
          </button>
        </p>
      )}
      <div className="lmGrid">
        {found.map((s) => (
          <section key={s.code}>
            <h3>
              <a href={s.path}>
                {s.name} <span>↗</span>
              </a>
            </h3>
            <small>{s.count} employer locations · 2023</small>
            <div>
              {s.cities.map((c) => (
                <a key={c.path} href={c.path}>
                  {c.name}
                </a>
              ))}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}
