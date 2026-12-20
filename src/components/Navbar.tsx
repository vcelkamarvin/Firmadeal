"use client";
import Link from "next/link";
import { Menu, X, UserRound } from "lucide-react";
import { usePathname } from "next/navigation";
import { useState, useRef } from "react";

const links = [
  ["/listings", "Unternehmen finden"],
  ["/#nachfolge", "Nachfolger finden"],
  ["/pricing", "Preise"],["/kaeufer","Für Käufer"],
  ["/blog", "Ratgeber"],
];
export default function Navbar() {
  const path = usePathname();
  const [open, set] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  function close() {
    set(false);
  }
  return (
    <header
      className="nach-nav"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          close();
          button.current?.focus();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) close();
      }}
    >
      <a href="#inhalt" className="sr-only focus:not-sr-only">
        Zum Inhalt
      </a>
      <div className="nach-wrap">
        <Link className="nach-logo" href="/" onClick={close}>
          <b>F</b>Firmadeal
        </Link>
        <button
          ref={button}
          className="nach-menu"
          aria-label={open ? "Menü schließen" : "Menü öffnen"}
          aria-expanded={open}
          aria-controls="navigation"
          onClick={() => set(!open)}
        >
          {open ? <X /> : <Menu />} Menü
        </button>
        <nav aria-label="Hauptmenü" id="navigation" data-open={open}>
          {links.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              onClick={close}
              aria-current={path === href ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
          <Link href="/dashboard" onClick={close}>
            <UserRound size={17} /> Konto
          </Link>
          <Link className="nach-btn" href="/unternehmenswert" onClick={close}>
            Kostenlos bewerten
          </Link>
        </nav>
      </div>
    </header>
  );
}
