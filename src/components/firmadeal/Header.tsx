"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, X } from "lucide-react";
import { useEffect, useRef } from "react";
import "./site-navigation.css";

const knowledge = [
  ["/#e-books", "E-Books für Käufer und Verkäufer"],
  ["/nachfolge-ratgeber", "Ratgeber"],
  ["/blog", "Blog"],
  ["/#finanzierung", "Finanzierung"],
  ["/nachfolge-atlas", "Nachfolge-Atlas"],
  ["/berater", "Beratung"],
] as const;

type PageLink = readonly [href: string, label: string];

function Links({items, pathname, onNavigate}: {
  items: readonly PageLink[];
  pathname: string;
  onNavigate: () => void;
}) {
  return <ul>{items.map(([href,label]) =>
    <li key={href}><Link href={href} aria-current={pathname === href ? "page" : undefined} onClick={onNavigate}>{label}</Link></li>
  )}</ul>;
}

export default function Header() {
  const pathname = usePathname();
  const header = useRef<HTMLElement>(null);
  const previousPath = useRef(pathname);

  function closeMenus() {
    header.current?.querySelectorAll<HTMLDetailsElement>("details[open]").forEach(menu => {menu.open = false;});
  }

  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    closeMenus();
  }, [pathname]);

  useEffect(() => {
    const currentHeader = header.current;
    if (!currentHeader) return;
    function outside(event: Event) {
      if (event.target instanceof Node && !currentHeader?.contains(event.target)) closeMenus();
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      const open = currentHeader?.querySelector<HTMLDetailsElement>("details[open]");
      if (!open) return;
      closeMenus();
      open.querySelector("summary")?.focus();
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, []);

  const on = (route: string) => pathname === route || pathname.startsWith(route + "/");
  const current = (route: string) => pathname === route ? "page" : on(route) ? "location" : undefined;
  const inKnowledge = ["/blog","/nachfolge-ratgeber","/nachfolge-atlas","/berater","/pricing","/konto","/login"].some(on);

  return <header ref={header} className="fd-header">
    <a className="fd-skip-link" href="#hauptinhalt" onClick={closeMenus}>Zum Inhalt springen</a>
    <div className="fd-wrap fd-header-inner">
      <Link href="/" className="fd-brand" aria-label="Firmadeal Startseite" onClick={closeMenus}>Firma<span>deal</span></Link>
      <nav className="fd-site-nav" aria-label="Hauptnavigation">
        <Link href="/listings" aria-current={current("/listings")} onClick={closeMenus}>Unternehmen kaufen</Link>
        <Link href="/kaufgesuche" aria-current={current("/kaufgesuche")} onClick={closeMenus}>Kaufgesuche</Link>
        <Link href="/unternehmenswert" aria-current={current("/unternehmenswert")} onClick={closeMenus}>Unternehmenswert</Link>
        <Link href="/unternehmen-verkaufen" aria-current={current("/unternehmen-verkaufen")} onClick={closeMenus}>Verkaufen</Link>
        <details className="fd-site-disclosure fd-site-disclosure-knowledge" name="firmadeal-navigation" suppressHydrationWarning>
          <summary className={inKnowledge ? "fd-site-current" : undefined}>Mehr <ChevronDown size={14} aria-hidden="true"/></summary>
          <div className="fd-site-panel">
            <Links items={[["/pricing","Preise"],...knowledge,["/konto","Mein Konto"]]} pathname={pathname} onNavigate={closeMenus}/>
          </div>
        </details>
      </nav>
      <div className="fd-site-actions">
        {pathname === "/" && <Link href="/listings" className="fd-site-sell fd-mobile-catalog" onClick={closeMenus}>Firmen kaufen</Link>}
        {!on("/sell") && !on("/einreichen") && <Link href="/sell" className="fd-site-sell" onClick={closeMenus}>Inserat erstellen</Link>}
        <details className="fd-site-mobile" name="firmadeal-navigation" suppressHydrationWarning>
          <summary className="fd-site-icon" aria-label="Menü">
            <Menu className="fd-site-menu-open" size={22} aria-hidden="true"/>
            <X className="fd-site-menu-close" size={22} aria-hidden="true"/>
          </summary>
          <nav className="fd-site-panel" aria-label="Mobile Navigation">
            {pathname === "/" && <Link href="/sell" className="fd-site-sell" onClick={closeMenus}>Inserat erstellen</Link>}
            <Links items={[
              ["/listings","Unternehmen kaufen"], ["/kaufgesuche","Kaufgesuche"],
              ["/unternehmenswert","Unternehmenswert"], ["/unternehmen-verkaufen","Verkaufen"],
              ["/pricing","Preise"], ["/konto","Mein Konto"],
            ]} pathname={pathname} onNavigate={closeMenus}/>
            <Links items={knowledge} pathname={pathname} onNavigate={closeMenus}/>
          </nav>
        </details>
      </div>
    </div>
  </header>;
}
