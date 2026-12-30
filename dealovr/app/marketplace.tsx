"use client";
import { useEffect, useState } from "react";
import { ArrowRight, MapPin, ArrowLeft } from "lucide-react";
import { industryPath, guideFor } from "../core/industries";
import { IndustryArt } from "./steps";
import type { Card } from "../core/publishing";
import { usd, states } from "../core/data";
import { SharedPreview } from "./sharing";
import type { Form } from "./state";
import "./marketplace.css";

const photo = (id: string, name: string) =>
  "/api/market?id=" + id + "&photo=" + name;
const locationText = (item: Card) => states[item.state] || "United States";
const labels = {
  model: "Business model",
  financials: "Financial overview",
  highlights: "Highlights",
  growth: "Growth opportunities",
  training: "Transition support",
  description: "Overview",
};
const categories: Record<string, string> = {
  "Coffee shops": "Restaurants",
  Bakeries: "Restaurants",
  Plumbing: "Home Services",
  "Electrical and mechanical contracting": "Home Services",
  "Automotive repair": "Automotive",
  "Car washes": "Automotive",
  "Accounting and tax practices": "Professional Services",
  "Dental practices": "Healthcare",
  "Apparel stores": "Retail",
  Trucking: "Transportation",
  "Moving and shipping": "Transportation",
  "Metal manufacturing": "Manufacturing",
  Software: "Technology",
  "Property management": "Professional Services",
  "Pest control": "Home Services",
  "Pool maintenance": "Home Services",
};
export function PublicListings({
  q = {},
  home = false,
  guide = false,
}: {
  q?: Form;
  home?: boolean;
  guide?: boolean;
}) {
  const [items, set] = useState<Card[]>([]),
    [error, fail] = useState(false);
  const [limit, more] = useState(home ? 4 : 12);
  useEffect(() => {
    let alive = true;
    fetch("/api/market", { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw Error();
        const data = await r.json();
        if (!Array.isArray(data)) throw Error();
        if (alive) set(data);
      })
      .catch(() => {
        if (alive) fail(true);
      });
    return () => {
      alive = false;
    };
  }, []);
  if (error)
    return (
      <p role="status">
        Seller listings are temporarily unavailable. Please refresh.
      </p>
    );
  const matches = items.filter((c) => {
    const text = [c.title, c.industry, c.summary, c.state, locationText(c)]
      .join(" ")
      .toLowerCase();
    return (
      (!q.cat ||
        q.cat === "All" ||
        q.cat === c.industry ||
        (!guide && q.cat === categories[c.industry])) &&
      (!q.q ||
        q.q
          .toLowerCase()
          .split(/\s+/)
          .every((word) => text.includes(word))) &&
      (!q.where ||
        [c.state, locationText(c)].some(
          (x) => x.toLowerCase() === q.where.toLowerCase(),
        )) &&
      (!q.min || c.price >= Number(q.min)) &&
      (!q.max || c.price <= Number(q.max)) &&
      (!q.featured || c.tier === 2) &&
      ![
        "tag",
        "earnings",
        "sales",
        "ebitda",
        "margin",
        "em",
        "growth",
        "multiple",
        "pe",
        "age",
        "staff",
        "hours",
      ].some((key) => q[key])
    );
  });
  if (q.sort === "Lowest price") matches.sort((a, b) => a.price - b.price);
  if (q.sort === "Highest price") matches.sort((a, b) => b.price - a.price);
  if (q.sort === "Newest")
    matches.sort((a, b) => b.publishedAt - a.publishedAt);

  if (!items.length || (guide && !matches.length)) return null;
  return (
    <section className="sellerMarket">
      <h3>
        {matches.length
          ? "Listed by sellers"
          : "No seller listings match these filters"}
      </h3>
      <div className="liveCards">
        {matches.slice(0, limit).map((c) => (
          <a key={c.id} href={"/listing/" + c.id} className="liveCard">
            <div className="liveCover">
              {c.photos[0] ? (
                <img src={photo(c.id, c.photos[0])} alt={c.title} />
              ) : (
                <IndustryArt industry={c.industry} />
              )}
              <b>{c.tier === 2 ? "Featured" : "For sale"}</b>
            </div>
            <div>
              <small>
                {c.industry} · {locationText(c)}
              </small>
              <h3>{c.title}</h3>
              <span className="between">
                <strong>{usd(c.price)}</strong>
                <ArrowRight size={19} />
              </span>
            </div>
          </a>
        ))}
      </div>
      {matches.length > limit && (
        <button className="secondary" onClick={() => more(limit + 12)}>
          Show more seller listings
        </button>
      )}
      {!guide && <h3>Sample listings</h3>}
    </section>
  );
}
export function PublicPage({ card }: { card: Card }) {
  const [index, show] = useState(0);
  const sector = guideFor(card.industry);
  return (
    <main className="wrap page livePage">
      <a href="/businesses" className="link line">
        <ArrowLeft size={16} /> All businesses
      </a>
      <div className="liveLayout">
        <article>
          <span className="line">
            <MapPin size={16} />
            {locationText(card)} · {card.industry}
          </span>
          <h1>{card.title}</h1>
          <div className="livePrice">
            <small>Asking price</small>
            <strong>{usd(card.price)}</strong>
          </div>
          <a className="primary jumpToMessages" href="#messages">
            Messages &amp; offers <ArrowRight size={17} />
          </a>
          {card.photos.length > 0 && (
            <>
              <img
                className="liveMain"
                alt={card.title}
                src={photo(card.id, card.photos[index])}
              />
              {card.photos.length > 1 && (
                <div className="actions">
                  {card.photos.map((key, i) => (
                    <button
                      key={key}
                      aria-label={"Show photo " + (i + 1)}
                      aria-pressed={i === index}
                      onClick={() => show(i)}
                    >
                      <img alt="" width={68} src={photo(card.id, key)} />
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
          <p>{card.summary}</p>
          {card.industry === "Pool maintenance" && (
            <a className="link" href={industryPath(card.industry)}>
              Calculate pool route revenue →
            </a>
          )}
          {sector && (
            <a className="link" href={industryPath(sector)}>
              {sector} valuation guide →
            </a>
          )}
          {Object.entries(card.details).map(([k, v]) => (
            <section key={k}>
              <h3>{labels[k as keyof typeof labels]}</h3>
              <p>{v}</p>
            </section>
          ))}
          <small>
            Seller-provided information. Verify claims independently before
            making a purchase.
          </small>
        </article>
        <div className="liveContact">
          <div className="livePrice">
            <small>Asking price</small>
            <strong>{usd(card.price)}</strong>
          </div>
          <SharedPreview listingId={card.id} />
        </div>
      </div>
    </main>
  );
}
