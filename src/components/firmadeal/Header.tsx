import Link from "next/link";
import { ArrowUpRight, Menu } from "lucide-react";
import { BrandMark } from "./Market";

const links = [
  ["/kaufgesuche", "Nachfolger finden"],
  ["/listings", "Unternehmen"],
  ["/nachfolge-atlas", "Nachfolge-Atlas"],
  ["/unternehmenswert", "Unternehmenswert"],
];

export default function Header() {
  return <header className="fd-header">
    <div className="fd-wrap fd-header-inner">
      <Link href="/" className="fd-brand" aria-label="Firmadeal Startseite"><BrandMark/>Firmadeal<span>.</span></Link>
      <nav className="fd-main-nav" aria-label="Hauptnavigation">{links.map(([href,label]) => <Link key={href} href={href}>{label}</Link>)}</nav>
      <div className="fd-header-actions"><Link href="/dashboard">Mein Konto</Link>
        <Link className="fd-button" href="/sell">Betrieb einreichen <ArrowUpRight size={16}/></Link></div>
      <details className="fd-menu"><summary aria-label="Menü öffnen"><Menu size={24}/></summary><nav aria-label="Mobile Hauptnavigation">
        {links.map(([href,label]) => <Link key={href} href={href}>{label}</Link>)}
        <Link href="/dashboard">Mein Konto</Link><Link href="/sell" className="fd-button">Betrieb einreichen</Link>
      </nav></details>
    </div>
  </header>;
}
