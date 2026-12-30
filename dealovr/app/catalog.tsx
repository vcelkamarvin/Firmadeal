import "./catalogue.css";
import { PublicListings } from "./marketplace";
import { useState, useRef } from "react";
import { track } from "./analytics";
import { MapView, near } from "./map";
import {
  Map as MapIcon,
  Search,
  MapPin,
  ChevronDown,
  ChevronRight,
  LayoutGrid,
  Sparkles,
  House,
  TreePine,
  Fan,
  HardHat,
  Car,
  Factory,
  Utensils,
  Stethoscope,
  Store,
  Laptop,
  ShoppingBag,
  Truck,
  BriefcaseBusiness,
  SlidersHorizontal,
  List,
  Bookmark,
  Tag,
} from "lucide-react";
import {
  inventory,
  states,
  slug,
  groups,
  collections,
  categoryUrl,
  usd,
  detailUrl,
  Biz,
} from "../core/data";
import { Grid } from "./cards";
import { Form, useUser } from "./state";
const categories = [
  "All",
  "Cleaning",
  "Home Services",
  "Landscaping",
  "HVAC",
  "Construction",
  "Automotive",
  "Manufacturing",
  "Restaurants",
  "Healthcare",
  "Retail",
  "Technology",
  "E-commerce",
  "Transportation",
  "Professional Services",
];
const icons = [
  LayoutGrid,
  Sparkles,
  House,
  TreePine,
  Fan,
  HardHat,
  Car,
  Factory,
  Utensils,
  Stethoscope,
  Store,
  Laptop,
  ShoppingBag,
  Truck,
  BriefcaseBusiness,
];
const cities = [...new Set(inventory.map((b) => b.place))];
const contains = (s: string, q = "") =>
  s.toLowerCase().includes(q.trim().toLowerCase());
export function SearchBox({ q = {} }: { q?: Form }) {
  const [what, set] = useState(q.q || ""),
    [where, location] = useState(q.where || ""),
    [focus, show] = useState("");
  return (
    <form
      action="/businesses"
      className="searchbox"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) show("");
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") show("");
      }}
    >
      {["q", "where"].map((key, i) => {
        const value = i ? where : what,
          Icon = i ? MapPin : Search;
        return (
          <div className="field" key={key}>
            <Icon />
            <label>
              {i ? "Location" : "Business or industry"}
              <input
                name={key}
                autoComplete="off"
                placeholder={i ? "City or state" : "What are you looking for?"}
                value={value}
                onFocus={() => show(key)}
                onChange={(e) => {
                  (i ? location : set)(e.target.value);
                  show(key);
                }}
              />
            </label>
            {focus === key && (
              <div className="pop">
                {(i
                  ? ["Locations"]
                  : ["Industries", "Locations", "Businesses"]
                ).map((t) => {
                  const options = (
                    t === "Industries"
                      ? groups
                      : t === "Locations"
                        ? [...cities, ...Object.values(states)]
                        : inventory.map((b) => b.title)
                  )
                    .filter((x) => contains(x, value))
                    .slice(0, i ? 7 : 3);
                  return options.length ? (
                    <div key={t}>
                      <b>{t}</b>
                      {options.map((x) => (
                        <button
                          type="button"
                          key={x}
                          onClick={() => {
                            if (t === "Businesses")
                              window.location.assign(
                                detailUrl(
                                  inventory.find((b) => b.title === x)!,
                                ),
                              );
                            else if (t === "Locations") {
                              location(x);
                              if (!i) set("");
                            } else set(x);
                            show("");
                          }}
                        >
                          {x}
                        </button>
                      ))}
                    </div>
                  ) : null;
                })}
              </div>
            )}
          </div>
        );
      })}
      <div className="field">
        <Tag />
        <label>
          Max price
          <select name="max" defaultValue={q.max || ""}>
            <option value="">Any price</option>
            {[
              ...new Set([
                100000,
                250000,
                500000,
                750000,
                1000000,
                1500000,
                3000000,
                5000000,
                ...(q.max ? [+q.max] : []),
              ]),
            ].map((p) => (
              <option key={p} value={p}>
                {usd(p)}
              </option>
            ))}
          </select>
        </label>
        <ChevronDown size={16} />
      </div>
      <button className="primary">
        <Search size={20} />
        Search
      </button>
    </form>
  );
}
export function Hero() {
  const [cat, choose] = useState("All"),
    [expanded, expand] = useState(false),
    [count, more] = useState(4),
    matches = inventory.filter((b) => cat === "All" || b.cat === cat),
    rail = useRef<HTMLDivElement>(null);
  return (
    <>
      <div className="wrap showcase" id="browse">
        <div className="between marketTop">
          <div>
            <h2>Businesses for sale</h2>
            <small>
              {matches.length} sample listings {cat !== "All" && "· " + cat}
            </small>
          </div>
          <div className="actions">
            <button
              aria-expanded={expanded}
              className="secondary quickSearch"
              onClick={() => expand(!expanded)}
            >
              <Search size={16} />
              Search
            </button>
            <a
              className="link line"
              href={cat === "All" ? "/businesses" : categoryUrl(cat)}
            >
              View all <ChevronRight size={16} />
            </a>
          </div>
        </div>
        <div className={"inlineSearch " + (expanded ? "reveal" : "")}>
          <SearchBox />
        </div>
        <div className="rail">
          <div ref={rail}>
            {categories.map((x, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={x}
                  aria-pressed={cat === x}
                  onClick={(e) => {
                    track("category_selected");
                    choose(x);
                    more(4);
                    e.currentTarget.scrollIntoView({
                      block: "nearest",
                      inline: "center",
                    });
                  }}
                >
                  <Icon />
                  {x}
                </button>
              );
            })}
          </div>
          <button
            aria-label="More categories"
            className="round"
            onClick={() => {
              const el = rail.current!;
              el.scrollTo({
                left:
                  el.scrollLeft + el.clientWidth >= el.scrollWidth - 4
                    ? 0
                    : el.scrollLeft + el.clientWidth * 0.68,
                behavior: "smooth",
              });
            }}
          >
            <ChevronRight />
          </button>
        </div>
        <PublicListings home q={{ cat }} />
        <Grid items={matches.slice(0, count)} />
        {matches.length > count && (
          <div className="showMore">
            <button className="secondary" onClick={() => more(count + 4)}>
              Show more businesses <ChevronDown size={16} />
            </button>
          </div>
        )}
      </div>
    </>
  );
}
const metrics: Record<string, [string, (b: Biz) => number]> = {
  min: ["Min price", (b) => b.price],
  max: ["Max price", (b) => b.price],
  sales: ["Min revenue", (b) => b.revenue],
  earnings: ["Min SDE", (b) => b.sde],
  ebitda: ["Min EBITDA", (b) => b.ebitda],
  margin: ["Min SDE margin %", (b) => (100 * b.sde) / b.revenue],
  em: ["Min EBITDA margin %", (b) => (100 * b.ebitda) / b.revenue],
  growth: ["Min growth %", (b) => b.growthRate],
  multiple: ["Max price / SDE", (b) => b.multiple],
  pe: ["Max price / EBITDA", (b) => b.price / b.ebitda],
  age: ["Min years", (b) => 2026 - b.year],
  staff: ["Min staff", (b) => b.staff],
  hours: ["Max hours / week", (b) => b.hours],
};
const sorts: Record<string, (b: Biz) => number> = {
  Recommended: (b) => b.id,
  Newest: (b) => b.days,
  "Lowest price": (b) => b.price,
  "Highest price": (b) => -b.price,
  "Highest revenue": (b) => -b.revenue,
  "Highest SDE": (b) => -b.sde,
  "Lowest multiple": (b) => b.multiple,
  "Highest growth": (b) => -b.growthRate,
  "Price reduced": (b) => -Number(b.tags.includes("Price reduced")),
};
export function Catalog({
  path,
  query,
  embedded,
}: {
  path: string[];
  query: Form;
  embedded?: boolean;
}) {
  const HeadingTag = embedded ? "h2" : "h1";
  const [route, name, place] = path,
    { data, update, notify } = useUser();
  const category =
    route === "categories" &&
    groups.find((g) => slug(g) + "-businesses" === name || slug(g) === name);
  const loc =
    Object.values(states).find((s) => slug(s) === (place || name)) ||
    inventory.find((b) => [slug(b.place), slug(b.city)].includes(name))?.place;
  const tag =
    route === "collections" && collections.find((c) => slug(c) === name);
  const [q, set] = useState<Form>({
    ...query,
    cat: category || query.cat || "",
    where: loc || query.where || "",
    tag: tag || query.tag || "",
    sort: route === "new" ? "Newest" : query.sort || "Recommended",
    featured: route === "featured" ? "yes" : query.featured || "",
  });
  const [open, show] = useState(false);
  const openFilters = useRef<HTMLButtonElement>(null);
  const closeFilters = useRef<HTMLButtonElement>(null);
  function toggleFilters(visible: boolean) {
    show(visible);
    requestAnimationFrame(() =>
      (visible ? closeFilters : openFilters).current?.focus(),
    );
  }
  const url =
    "/businesses?" +
    new URLSearchParams(Object.entries(q).filter(([, v]) => !!v)).toString();
  function change(key: string, v: string) {
    const next = { ...q, page: "", [key]: v };
    set(next);
    if (key !== "page") track("marketplace_searched");
    history.replaceState(
      null,
      "",
      "/businesses?" +
        new URLSearchParams(Object.entries(next).filter(([, v]) => !!v)),
    );
  }
  const tags = q.tag?.split("|").filter(Boolean) || [];
  const items = inventory
    .filter(
      (b) =>
        (!q.featured || b.id < 10487) &&
        (!q.cat ||
          [
            b.cat,
            b.sub,
            b.tags.includes("Franchise") ? "Franchises" : "",
          ].includes(q.cat)) &&
        (!q.where ||
          [b.state, states[b.state]].some(
            (x) => x.toLowerCase() === q.where.toLowerCase(),
          ) ||
          near(b, q.where, q.radius) ||
          (!q.radius && q.where.length > 2 && contains(b.place, q.where))) &&
        tags.every((t) => b.tags.includes(t)) &&
        (!q.q ||
          q.q
            .toLowerCase()
            .split(/\s+/)
            .every((w) =>
              contains(
                [
                  b.title,
                  b.cat,
                  b.sub,
                  b.place,
                  states[b.state],
                  b.tags.join(" "),
                ].join(" "),
                w.replace(/s$/, ""),
              ),
            )) &&
        Object.entries(metrics).every(
          ([k, [label, get]]) =>
            !q[k] ||
            (label.startsWith("Max") ? get(b) <= +q[k] : get(b) >= +q[k]),
        ),
    )
    .sort((a, b) => {
      const score = Object.hasOwn(sorts, q.sort)
        ? sorts[q.sort]
        : sorts.Recommended;
      return score(a) - score(b);
    });
  const page = Math.max(
    1,
    Math.min(+q.page || 1, Math.ceil(items.length / 12)),
  );
  return (
    <main
      className={"wrap page dealBrowser" + (embedded ? " embeddedMarket" : "")}
    >
      <HeadingTag>
        {q.featured ? (
          "Featured businesses"
        ) : route === "new" ? (
          "New to Dealovr"
        ) : (
          <>
            {q.cat ? q.cat + " businesses" : "Businesses"} <em>for sale</em>
          </>
        )}
        {!q.featured && route !== "new" && q.where && (
          <>
            {" "}
            in <em>{q.where}</em>
          </>
        )}
      </HeadingTag>
      <div className="catalogSearch" role="search" aria-label="Find a business">
        {["q", "where"].map((k, i) => (
          <label key={k}>
            {i ? (
              <MapPin aria-hidden size={18} />
            ) : (
              <Search aria-hidden size={18} />
            )}
            <span>{i ? "Location" : "Search"}</span>
            <input
              type="search"
              value={q[k] || ""}
              aria-label={i ? "Location" : "Search"}
              placeholder={i ? "City or ZIP" : "Business or industry"}
              onChange={(e) => change(k, e.target.value)}
            />
          </label>
        ))}
        <label>
          <span>Industry</span>
          <select value={q.cat} onChange={(e) => change("cat", e.target.value)}>
            <option value="">All industries</option>
            {q.cat && !groups.includes(q.cat) && <option>{q.cat}</option>}
            {groups.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="catalog">
        <aside
          className={open ? "filters open" : "filters"}
          aria-label="Filter results"
          onKeyDown={(event) => {
            if (event.key === "Escape" && open) toggleFilters(false);
          }}
        >
          <div className="between">
            <h3>Filters</h3>
            <button
              className="mobile link"
              ref={closeFilters}
              onClick={() => toggleFilters(false)}
            >
              Close
            </button>
            <a href="/businesses" className="link">
              Clear all
            </a>
          </div>
          <label>
            Radius from city or ZIP
            <select
              value={q.radius || ""}
              onChange={(e) => change("radius", e.target.value)}
            >
              <option value="">Exact area</option>
              {[25, 50, 100, 250, 500].map((r) => (
                <option key={r} value={r}>
                  {r} miles
                </option>
              ))}
            </select>
          </label>
          <h3>Price & earnings</h3>
          <input
            aria-label="Maximum price slider"
            type="range"
            min={50000}
            max={5000000}
            step={25000}
            value={q.max || 5000000}
            onChange={(e) => change("max", e.target.value)}
          />
          {["main", "more"].map((group) => {
            const fields = (
              <div className="fields">
                {Object.entries(metrics)
                  .filter((_, i) => (group === "main" ? i < 4 : i >= 4))
                  .map(([k, [l]]) => (
                    <label key={k}>
                      {l}
                      <input
                        type="number"
                        step="any"
                        min={0}
                        placeholder="Any"
                        value={q[k] || ""}
                        onChange={(e) => change(k, e.target.value)}
                      />
                    </label>
                  ))}
              </div>
            );
            return group === "main" ? (
              <div key={group}>{fields}</div>
            ) : (
              <details key={group}>
                <summary>More financial filters</summary>
                {fields}
              </details>
            );
          })}
          <details>
            <summary>Business features</summary>
            {collections.map((t) => (
              <label className="check" key={t}>
                <input
                  type="checkbox"
                  checked={tags.includes(t)}
                  onChange={() =>
                    change(
                      "tag",
                      (tags.includes(t)
                        ? tags.filter((a) => a !== t)
                        : [...tags, t]
                      ).join("|"),
                    )
                  }
                />
                {t}
              </label>
            ))}
          </details>
          <button
            className="primary mobile"
            onClick={() => toggleFilters(false)}
          >
            Show {items.length} businesses
          </button>
        </aside>
        <div>
          <div className="between toolbar">
            <button
              className="mobile secondary"
              ref={openFilters}
              aria-expanded={open}
              onClick={() => toggleFilters(true)}
            >
              <SlidersHorizontal />
              Filters
            </button>
            <b aria-live="polite">
              <span>{items.length}</span> sample{" "}
              {items.length === 1 ? "listing" : "listings"}
            </b>
            <button
              onClick={() => {
                if (!data.searches.includes(url))
                  update({ searches: [url, ...data.searches] });
                notify("Search saved in Dashboard");
              }}
            >
              <Bookmark size={18} />
              Save search
            </button>
            <select
              aria-label="Sort"
              value={q.sort}
              onChange={(e) => change("sort", e.target.value)}
            >
              {Object.keys(sorts).map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <button
              aria-label="Map view"
              aria-pressed={q.view === "map"}
              onClick={() => change("view", q.view === "map" ? "" : "map")}
            >
              <MapIcon size={20} />
            </button>
            <button
              aria-label="Toggle list view"
              aria-pressed={!q.view || q.view === "list"}
              title={
                q.view === "grid" || q.view === "map"
                  ? "List view"
                  : "Grid view"
              }
              onClick={() =>
                change(
                  "view",
                  q.view === "grid" || q.view === "map" ? "list" : "grid",
                )
              }
            >
              {q.view === "grid" || q.view === "map" ? (
                <List />
              ) : (
                <LayoutGrid />
              )}
            </button>
          </div>
          <div className="actions">
            {Object.entries(q)
              .filter(([k, v]) => v && !["page", "view", "sort"].includes(k))
              .map(([k, v]) => (
                <button className="chip" key={k} onClick={() => change(k, "")}>
                  {metrics[k]?.[0]}{" "}
                  {["max", "min", "sales", "earnings", "ebitda"].includes(k) &&
                  Number.isFinite(+v)
                    ? usd(+v)
                    : v}{" "}
                  ×
                </button>
              ))}
          </div>
          {page === 1 && <PublicListings q={q} />}
          {q.view === "map" ? (
            <MapView items={items} />
          ) : (
            <>
              <Grid
                items={items.slice((page - 1) * 12, page * 12)}
                list={q.view !== "grid"}
                recent={q.sort === "Newest"}
              />
              <div className="actions pages">
                {Array.from(
                  { length: Math.ceil(items.length / 12) },
                  (_, i) => (
                    <button
                      className={i + 1 === page ? "primary" : "secondary"}
                      key={i}
                      onClick={() => {
                        change("page", String(i + 1));
                        window.scrollTo(0, 0);
                      }}
                    >
                      {i + 1}
                    </button>
                  ),
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
