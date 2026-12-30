"use client";
import { Children, useState, type ReactNode } from "react";
import { ArrowDown, ArrowRight } from "lucide-react";
import Link from "next/link";

export function ListingShelf({ children }: { children: ReactNode }) {
  const [shown, setShown] = useState(4);
  const items = Children.toArray(children);
  return (
    <div className="fm-shelf">
      <div className="fd-home-listing-grid">{items.slice(0, shown)}</div>
      <div className="fm-more">
        {shown < items.length ? (
          <button type="button" onClick={() => setShown((n) => n + 4)}>
            Weitere Inserate <ArrowDown size={16} />
          </button>
        ) : (
          <Link href="/listings">
            Zum Katalog <ArrowRight size={16} />
          </Link>
        )}
      </div>
    </div>
  );
}
