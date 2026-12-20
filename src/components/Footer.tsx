import Link from "next/link";
import { BrandMark } from "./firmadeal/Market";

const links = [
  ["/kaufgesuche","Kaufgesuche"], ["/listings","Unternehmen"], ["/unternehmenswert","Unternehmenswert"],
  ["/nachfolge-atlas","Nachfolge-Atlas"], ["/berater","Beratung"], ["/nachfolge-ratgeber","Ratgeber"],
  ["/pricing","Preise"], ["/blog","Blog"], ["/datenschutz","Datenschutz"], ["/agb","AGB"], ["/impressum","Impressum"],
];

export default function Footer() {
  return <footer className="fd-footer"><div className="fd-wrap">
    <Link href="/" className="fd-brand"><BrandMark/>Firmadeal<span>.</span></Link>
    <p>Unternehmensnachfolge in Deutschland, Österreich und der Schweiz.</p>
    <nav aria-label="Weitere Seiten">{links.map(([href,label]) => <Link key={href} href={href}>{label}</Link>)}</nav>
    <a href="mailto:info@firmadeal.de">info@firmadeal.de</a>
  </div></footer>;
}
