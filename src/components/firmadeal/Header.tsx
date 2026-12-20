"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { useRef } from "react";

const links = [
  { href:"/#bewertung", label:"Unternehmenswert" },
  { href:"/listings", label:"Unternehmen" },
  { href:"/kaufgesuche", label:"Kaufgesuche" },
  { href:"/#deutschlandkarte", label:"Marktanalyse" },
];

export default function Header() {
  const pathname = usePathname();
  const menu = useRef<HTMLDetailsElement>(null);
  const closeMenu = () => {if(menu.current) menu.current.open=false;};
  const active = (href:string) => href==="/#bewertung" ? pathname==="/" || pathname.startsWith("/unternehmenswert") : href==="/#deutschlandkarte" ? pathname.startsWith("/nachfolge-atlas") : pathname.startsWith(href);

  return <header className="fd-header">
    <div className="fd-wrap fd-header-inner">
      <Link href="/" className="fd-brand" aria-label="Firmadeal Startseite" onClick={closeMenu}>Firmadeal</Link>
      <nav className="fd-main-nav" aria-label="Marktplatz">
        {links.map(({href,label})=><Link key={href} href={href} aria-current={active(href) ? "page" : undefined}>{label}</Link>)}
      </nav>
      <div className="fd-header-actions"><Link href="/konto">Mein Konto</Link>
        <Link className="fd-button" href="/unternehmen-verkaufen">Unternehmen anbieten</Link>
      </div>
      <div className="fd-header-mobile">
        <Link className="fd-button" href="/unternehmen-verkaufen" onClick={closeMenu}>Anbieten</Link>
        <details ref={menu} className="fd-menu">
          <summary aria-label="Menü öffnen"><Menu size={23}/></summary>
          <nav aria-label="Mobile Navigation">
            {links.map(({href,label})=><Link key={href} href={href} onClick={closeMenu} aria-current={active(href) ? "page" : undefined}>{label}</Link>)}
            <Link href="/konto" onClick={closeMenu}>Mein Konto</Link>
          </nav>
        </details>
      </div>
    </div>
  </header>;
}
