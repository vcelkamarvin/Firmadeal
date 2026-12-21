import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { CookieSettingsButton } from "./CookieBanner";

const groups = [
  {title:"Marktplatz",links:[["/listings","Unternehmen kaufen"],["/kaufgesuche","Kaufgesuche"],["/kaeufer","Suchprofil erstellen"],["/listings/archiv","Frühere Inserate"]]},
  {title:"Verkaufen",links:[["/sell","Inserat erstellen"],["/unternehmenswert","Unternehmenswert"],["/unternehmen-verkaufen","Ablauf und Preise"],["/konto","Mein Konto"]]},
  {title:"Wissen",links:[["/nachfolge-atlas","Nachfolge-Atlas"],["/nachfolge-ratgeber","Ratgeber"],["/#finanzierung","Finanzierung"],["/berater","Beratung"],["/blog","Blog"]]},
];
const legal = [["/impressum","Impressum"],["/datenschutz","Datenschutz"],["/agb","AGB"],["/agb#widerruf","Widerruf"]];

function FooterLinks({links}:{links:string[][]}) {
  return <ul>{links.map(([href,label])=><li key={href}><Link href={href}>{label}</Link></li>)}</ul>;
}

export default function Footer() {
  return <footer className="fd-footer"><div className="fd-wrap">
    <div className="fd-footer-top">
      <div className="fd-footer-brand">
        <Link href="/" className="fd-brand">Firmadeal</Link>
        <p>Unternehmensnachfolge in Deutschland, Österreich und der Schweiz.</p>
        <a href="mailto:info@firmadeal.de">info@firmadeal.de</a>
      </div>
      <nav className="fd-footer-nav" aria-label="Weitere Seiten">
        {groups.map(({title,links})=><section key={title}><h2>{title}</h2><FooterLinks links={links}/></section>)}
      </nav>
      <nav className="fd-footer-mobile" aria-label="Weitere Seiten">
        {groups.map(({title,links})=><details key={title}>
          <summary>{title}<ChevronDown size={16} aria-hidden="true"/></summary><FooterLinks links={links}/>
        </details>)}
      </nav>
    </div>
    <div className="fd-footer-legal">
      <p>© {new Date().getFullYear()} Firmadeal</p>
      <nav aria-label="Rechtliches">{legal.map(([href,label])=><Link key={href} href={href}>{label}</Link>)}<CookieSettingsButton/></nav>
    </div>
  </div></footer>;
}
