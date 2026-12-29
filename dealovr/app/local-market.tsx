import {
  byState,
  cities,
  totals,
  cityPath,
  localPages,
  change,
  number,
  sectorsByNaics,
} from "../core/local-markets";
import { origin } from "../core/seo";
import { industryPath } from "../core/industries";
import { guides } from "../core/industry-guides";
import { LocalValuation, MarketDirectory } from "./market-tools";
import "./industries/industry.css";
import "./local-market.css";

const source = "https://www.census.gov/programs-surveys/cbp/data/datasets.html";
const directory = byState.map((s) => ({
  name: s.name,
  path: s.path,
  code: s.code,
  count: number(totals[s.code].est),
  cities: s.cities.map((c) => ({ name: c.name, path: cityPath(c) })),
}));
function Schema({
  path,
  crumbs,
}: {
  path: string;
  crumbs: [string, string][];
}) {
  const [name, description] = localPages.get(path)!;
  const data = {
    "@context": "https://schema.org",
    "@type": path === "/locations" ? "CollectionPage" : "WebPage",
    name,
    description,
    url: origin + path,
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: crumbs.map(([name, url], i) => ({
        "@type": "ListItem",
        position: i + 1,
        name,
        item: origin + url,
      })),
    },
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}

export default function LocalMarket({
  urlPath,
  hasCatalog,
}: {
  urlPath: string;
  hasCatalog: boolean;
}) {
  const crumbs: [string, string][] = [
    ["Dealovr", "/"],
    ["US markets", "/locations"],
  ];
  if (urlPath === "/locations")
    return (
      <main className="ig lm">
        <Schema path={urlPath} crumbs={crumbs} />
        <div className="igBanner">
          <div className="igOverview wrap">
            <div>
              <h1>
                Business markets <em>across the US</em>
              </h1>
              <p>
                Compare 50 states and {cities.length} city markets. See where
                employers operate, then value your business using earnings and
                reported US sales.
              </p>
              <a className="igSource" href={source}>
                US Census Bureau · County Business Patterns ↗
              </a>
            </div>
            <img
              className="lmMap"
              src="/us.svg"
              width="900"
              height="540"
              alt=""
            />
          </div>
        </div>
        <MarketDirectory rows={directory} />
      </main>
    );
  const state = byState.find(
    (s) => s.path === urlPath || s.cities.some((c) => cityPath(c) === urlPath),
  )!;
  const city = state.cities.find((c) => cityPath(c) === urlPath);
  const region = totals[state.code],
    stats = city || region;
  const label = city ? city.name + ", " + state.code : state.name;
  const areas = city
    ? city.zips.map((z) => ({ label: z.zip, n: z.est, href: "" }))
    : state.cities.map((c) => ({ label: c.name, n: c.est, href: cityPath(c) }));
  const industries = Object.entries(stats.mix).sort((a, b) => b[1] - a[1]);
  const top = industries.slice(0, 5);
  // Compare the five largest tracked activities with their wider market.
  const reference = city ? [region] : Object.values(totals);
  const total = reference.reduce((sum, item) => sum + item.est, 0);
  const focus = top
    .map(([id, n]) => {
      const baseline =
        reference.reduce((sum, item) => sum + (item.mix[id] || 0), 0) / total;
      const share = n / stats.est;
      return { id, share, baseline, ratio: baseline ? share / baseline : 0 };
    })
    .sort((a, b) => b.ratio - a.ratio)[0];
  const [activity, sector] = sectorsByNaics[focus.id];
  const peers = state.cities.filter((c) => c !== city);
  crumbs.push([state.name, state.path]);
  if (city) crumbs.push([city.name, urlPath]);
  return (
    <article className="ig lm">
      <Schema path={urlPath} crumbs={crumbs} />
      <div className="igBanner">
        <div className="wrap igHero">
          <div>
            <nav aria-label="Breadcrumb" className="igCrumbs">
              {crumbs.slice(0, -1).map(([name, url]) => (
                <a key={url} href={url}>
                  {name} /
                </a>
              ))}
              {crumbs.at(-1)?.[0]}
            </nav>
            <h1>
              What’s a business worth in <em>{label}?</em>
            </h1>
            <p>
              Start with annual owner earnings. Use the local figures below to
              compare the size and mix of the market a buyer would enter.
            </p>
            <dl>
              <div>
                <dt>Employer locations</dt>
                <dd>{number(stats.est)}</dd>
              </div>
              <div>
                <dt>Jobs</dt>
                <dd>{number(stats.jobs)}</dd>
              </div>
              <div>
                <dt>Location change</dt>
                <dd>{change(stats)}</dd>
              </div>
            </dl>
            <div className="igSource">
              {city
                ? city.zipCount + " ZIP codes labeled " + city.name
                : state.name + " statewide"}{" "}
              · 2023 vs. 2022
            </div>
            <div className="lmJump">
              <a href="#market">Explore local data ↓</a>
              <a href={hasCatalog ? "#listings" : state.path + "#listings"}>
                {hasCatalog
                  ? "Browse listings ↓"
                  : "Browse " + state.code + " listings →"}
              </a>
            </div>
          </div>
          <LocalValuation initial={sector} code={state.code} />
        </div>
      </div>
      <div className="wrap lmBody" id="market">
        <section>
          <h2>{city ? "Where employers operate" : "Compare city markets"}</h2>
          <p>
            {city ? (
              <>
                The largest reported concentration among {city.name} ZIP codes
                is {areas[0].label}, with {number(areas[0].n)} employer
                locations. Compare these ZIPs with your customer addresses to
                see where your business depends on repeat trade.
              </>
            ) : (
              <>
                In {state.name}, employer locations went from{" "}
                {number(stats.previous)} in 2022 to {number(stats.est)} in 2023.
                Compare selected postal areas below, or open a city for a
                breakdown by ZIP code.
              </>
            )}
          </p>
          <div className="lmBars">
            {areas.map((a) => (
              <div key={a.label}>
                <span>
                  {a.href ? <a href={a.href}>{a.label} ↗</a> : a.label}
                </span>
                <span className="lmTrack">
                  <span style={{ width: (100 * a.n) / areas[0].n + "%" }} />
                </span>
                <strong>{number(a.n)}</strong>
              </div>
            ))}
          </div>
          {city && (
            <p>
              Across ZIPs reported in both years, the count moved from{" "}
              {number(city.previous)} to {number(city.comparable)} (
              {change(city)}). Statewide,{" "}
              <a className="link" href={state.path}>
                {state.name}
              </a>{" "}
              recorded {change(region)}.
            </p>
          )}
        </section>
        <section>
          <h2>Industry mix in {city?.name || label}</h2>
          <p>
            Five of the {industries.length} tracked industries with published
            counts, ranked by employer locations. Select a related guide to
            review a sale.
          </p>
          <div className="lmTable">
            {top.map(([naics, n]) => {
              const [name, guide] = sectorsByNaics[naics];
              return (
                <a key={naics} href={industryPath(guide)}>
                  <span>
                    {name}
                    <small>NAICS {naics}</small>
                  </span>
                  <strong>{number(n)} ↗</strong>
                </a>
              );
            })}
          </div>
        </section>
      </div>
      <aside className="wrap lmAdvice">
        <div>
          <h2>What to check in {sector.toLowerCase()}</h2>
          <p>
            In 2023,{" "}
            {activity
              .toLowerCase()
              .replace("cpa", "CPA")
              .replace("hvac", "HVAC")}{" "}
            made up {(focus.share * 100).toFixed(2)}% of employer locations in{" "}
            {city ? "the " + city.name + " ZIP areas" : label}, compared with{" "}
            {(focus.baseline * 100).toFixed(2)}%{" "}
            {city ? "statewide" : "across the 50 states"}.
          </p>
          <p>{guides[sector].checks[0]}</p>
        </div>
        <a className="primary" href={industryPath(sector)}>
          View valuation guide →
        </a>
      </aside>
      <div className="wrap lmBottom">
        <small>
          <a className="link" href={source}>
            US Census Bureau · County Business Patterns, 2022–23 ↗
          </a>{" "}
          · Counts cover establishments with employees. One firm can have
          several locations. These figures measure operating sites, not
          businesses listed for sale. City data groups ZIP codes by postal name
          and state. Boundaries may differ from city limits. Industry counts can
          be understated when individual ZIP figures are withheld.
        </small>
        {city && (
          <div className="lmPeers">
            <strong>More in {state.name}</strong>
            {peers.map((p) => (
              <a key={p.name} href={cityPath(p)}>
                {p.name} →
              </a>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
