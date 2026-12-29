import Link from "next/link";
import { CookieSettingsButton } from "./CookieBanner";

const groups = [
  {
    title: "Kaufen",
    links: [
      ["/listings", "Unternehmen kaufen"],
      ["/kaufguide/kostenlos", "E-Book für Käufer"],
      ["/listings#market-current", "Aktuelle Angebote"],
      ["/listings#fruehere-inserate", "Frühere Inserate"],
      ["/kaeufer", "Suchprofil erstellen"],
    ],
  },
  {
    title: "Verkaufen",
    links: [
      ["/sell", "Unternehmen anbieten"],
      ["/ebook/kostenlos", "E-Book für Verkäufer"],
      ["/unternehmen-verkaufen", "Ablauf der Übergabe"],
      ["/unternehmenswert", "Unternehmenswert berechnen"],
      ["/pricing", "Preise"],
      ["/kaufgesuche", "Kaufgesuche ansehen"],
    ],
  },
  {
    title: "Markt und Finanzierung",
    links: [
      ["/nachfolge-atlas", "Nachfolge-Atlas"],
      ["/#finanzierung", "Finanzierung"],
      ["/berater", "Beratung"],
    ],
  },
  {
    title: "Wissen und Konto",
    links: [
      ["/nachfolge-ratgeber", "Ratgeber"],
      ["/blog", "Blog"],
      ["/konto", "Mein Konto"],
      ["/konto?bereich=merkliste", "Merkliste"],
    ],
  },
];

const legal = [["/impressum","Impressum"],["/datenschutz","Datenschutz"],["/agb","AGB"],["/agb#widerruf","Widerruf"]];

export default function Footer() {
  return <footer className="fd-footer"><div className="fd-wrap">
    <div className="fd-footer-top">
      <div className="fd-footer-brand">
        <Link href="/" className="fd-brand">Firma<span>deal</span></Link>
        <p>Unternehmensnachfolge in Deutschland, Österreich und der Schweiz.</p>
        <a href="mailto:info@firmadeal.de">info@firmadeal.de</a>
      </div>
      <nav className="fd-footer-nav" aria-label="Weitere Seiten">
        {groups.map(({title,links})=><section key={title}><h2>{title}</h2>
          <ul>{links.map(([href,label])=><li key={href}><Link href={href}>{label}</Link></li>)}</ul>
        </section>)}
      </nav>
    </div>
    <div className="fd-footer-legal">
      <p>© {new Date().getFullYear()} Firmadeal</p>
      <nav aria-label="Rechtliches">{legal.map(([href,label])=><Link key={href} href={href}>{label}</Link>)}<CookieSettingsButton/></nav>
    </div>
  </div></footer>;
}
