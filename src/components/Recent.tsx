"use client";
import { useEffect, useState } from "react";
import ListingGridCard, { type CardFields } from "./ListingGridCard";
export default function Recent() {
  const [data, set] = useState<CardFields[] | null>();
  useEffect(() => {
    let live = true;
    async function refresh() {
      set(undefined);
      try {
        const res = await fetch("/api/recent", { cache: "no-store" });
        const result = res.ok ? await res.json() : null;
        if (live) set(Array.isArray(result?.items) ? result.items : null);
      } catch {
        if (live) set(null);
      }
    }
    void refresh();
    addEventListener("focus", refresh);
    return () => {
      live = false;
      removeEventListener("focus", refresh);
    };
  }, []);
  return data?.length ? (
    <div className="nach-cols">
      {data.map((item) => (
        <div key={item.id}>
          <ListingGridCard listing={item} />
          <time dateTime={item.created_at} className="block text-sm mt-2">
            Veröffentlicht am{" "}
            {new Date(item.created_at).toLocaleDateString("de-DE", {
              timeZone: "Europe/Berlin",
            })}
          </time>
        </div>
      ))}
    </div>
  ) : (
    <p className="nach-empty" role="status">
      {data === undefined
        ? "Angebote werden geladen …"
        : data === null
          ? "Die Vorschau ist derzeit nicht verfügbar."
          : "Aktuell gibt es hier keine neuen Angebote."}{" "}
      <a href="/listings">Alle Inserate durchsuchen →</a>
    </p>
  );
}
