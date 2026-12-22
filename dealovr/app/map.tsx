import { useState } from "react";
import { Biz, usd, detailUrl } from "../core/data";
import { geo, zipCities } from "../core/geo";
import pins from "../core/pins.json";
export function near(b: Biz, where = "", radius = "") {
  const query = where.trim().toLowerCase();
  const city =
    (Object.hasOwn(zipCities, query) ? zipCities[query] : undefined) ||
    Object.keys(geo).find(
      (c) =>
        c.toLowerCase() === query || c.toLowerCase() === query.split(",")[0],
    );
  if (!city) return false;
  const [x, y] = geo[city],
    [a, d] = geo[b.city],
    rad = Math.PI / 180;
  return (
    3959 *
      2 *
      Math.asin(
        Math.sqrt(
          Math.sin(((x - a) * rad) / 2) ** 2 +
            Math.cos(x * rad) *
              Math.cos(a * rad) *
              Math.sin(((y - d) * rad) / 2) ** 2,
        ),
      ) <=
    (+radius || 0)
  );
}
export function MapView({ items }: { items: Biz[] }) {
  const [city, set] = useState(""),
    towns = [...new Set(items.map((x) => x.city))];
  return (
    <>
      <div className="map">
        <img src="/us.svg" alt="US market areas" />
        {towns.map((t) => {
          const [x, y] = pins[t as keyof typeof pins];
          return (
            <button
              key={t}
              title={t}
              aria-label={t}
              style={{ left: x / 9 + "%", top: y / 5.4 + "%" }}
              onClick={() => set(t)}
              aria-pressed={t === city}
            />
          );
        })}
      </div>
      <small>Approximate city centers · Select a marker or choose a city</small>
      <select
        aria-label="Map city"
        onChange={(e) => set(e.target.value)}
        value={city}
      >
        <option value="">All cities</option>
        {towns.map((t) => (
          <option key={t}>{t}</option>
        ))}
      </select>
      {items
        .filter((x) => !towns.includes(city) || x.city === city)
        .map((b) => (
          <a className="maprow between" href={detailUrl(b)} key={b.id}>
            {b.title} · {b.place}
            <b>{usd(b.price)}</b>
          </a>
        ))}
    </>
  );
}
