import { useState, useRef } from "react";
import {
  Heart,
  Scale,
  ChevronLeft,
  ChevronRight,
  MapPin,
  ArrowRight,
} from "lucide-react";
import { IndustryArt } from "./steps";
import { Biz, usd, detailUrl } from "../core/data";
import { useUser } from "./state";
export function Save({ b, label = false }: { b: Biz; label?: boolean }) {
  const { data, toggle } = useUser(),
    active = data.saved.includes(b.id);
  return (
    <button
      className="save"
      aria-pressed={active}
      aria-label={active ? "Unsave " + b.title : "Save " + b.title}
      onClick={() => toggle("saved", b.id)}
    >
      <Heart size={20} fill={active ? "#164c3a" : "none"} />
      {label && (active ? "Saved" : "Save")}
    </button>
  );
}
export function Compare({ b, label = false }: { b: Biz; label?: boolean }) {
  const { data, toggle } = useUser(),
    active = data.compare.includes(b.id);
  return (
    <button
      className="compare"
      aria-label={"Compare " + b.title}
      aria-pressed={active}
      title={active ? "Remove from comparison" : "Compare"}
      onClick={() => toggle("compare", b.id)}
    >
      <Scale size={18} />
      {label && (active ? "Added" : "Compare")}
    </button>
  );
}
export function useGallery(b: Biz) {
  const [i, go] = useState(0),
    start = useRef(0),
    n = b.photos.length;
  const move = (d: number) => go((j) => (j + n + d) % n);
  return {
    i,
    go,
    swipe: {
      onTouchStart: (e: React.TouchEvent) =>
        (start.current = e.touches[0].clientX),
      onTouchEnd: (e: React.TouchEvent) => {
        const d = start.current - e.changedTouches[0].clientX;
        if (Math.abs(d) > 45) move(Math.sign(d));
      },
    },
    buttons: (
      <>
        {[-1, 1].map((d) => (
          <button
            key={d}
            className={"round " + (d === 1 ? "next" : "prev")}
            aria-label={d === 1 ? "Next photo" : "Previous photo"}
            onClick={() => move(d)}
          >
            {d === 1 ? <ChevronRight /> : <ChevronLeft />}
          </button>
        ))}
        <div className="dots">
          {b.photos.map((_, j) => (
            <i key={j} className={j === i ? "on" : ""} />
          ))}
        </div>
      </>
    ),
  };
}
export function Card({ b, recent = false }: { b: Biz; recent?: boolean }) {
  const { i, buttons, swipe } = useGallery(b);
  return (
    <article className="card">
      <div className="picture" {...swipe}>
        <a href={detailUrl(b)} tabIndex={-1} aria-hidden="true">
          <img
            srcSet={
              b.photos[i].replace("/photos/", "/small/") +
              " 480w, " +
              b.photos[i] +
              " 960w"
            }
            sizes="(max-width:680px) 90vw,(max-width:940px) 46vw, (max-width:1180px) 32vw, 350px"
            loading="lazy"
            alt={b.sub}
            src={b.photos[i]}
          />
        </a>
        <Save b={b} />
        {recent ? (
          <small>{b.days ? b.days + "d ago" : "Today"}</small>
        ) : (
          b.finance && <small>Seller financing</small>
        )}
        {buttons}
      </div>
      <div className="info">
        <h3>
          <a href={detailUrl(b)}>{b.title}</a>
        </h3>
        <div className="muted line">
          <MapPin size={15} />
          {b.place}
        </div>
        <div className="between">
          <strong>{usd(b.price)}</strong>
          <Compare b={b} />
        </div>
        <div className="stats">
          {["Revenue", "Cash flow", "Multiple"].map((l, i) => (
            <div
              key={l}
              title={
                [
                  "Annual sales",
                  "Annual seller’s discretionary earnings",
                  "Asking price divided by SDE",
                ][i]
              }
            >
              {l}
              <b>
                {[usd(b.revenue), usd(b.sde), b.multiple.toFixed(2) + "x"][i]}
              </b>
            </div>
          ))}
        </div>
      </div>
    </article>
  );
}
export function Grid({
  items,
  recent,
  list,
}: {
  items: Biz[];
  recent?: boolean;
  list?: boolean;
}) {
  return items.length ? (
    <div className={"grid " + (list ? "list" : "")}>
      {items.map((b) => (
        <Card b={b} key={b.id} recent={recent} />
      ))}
    </div>
  ) : (
    <div className="box">
      <IndustryArt industry="Search" />
      No businesses here yet.{" "}
      <a className="link" href="/businesses">
        Explore all businesses
      </a>
    </div>
  );
}
export function Heading({ title, href }: { title: string; href?: string }) {
  return (
    <div className="between heading">
      <h2>
        {title}
        {(title === "Featured businesses" ||
          title === "New to Dealovr" ||
          title.endsWith(" businesses")) && (
          <small className="demo">Demo listings</small>
        )}
      </h2>
      {href && (
        <a href={href} className="line link">
          View all <ArrowRight size={17} />
        </a>
      )}
    </div>
  );
}
