import Link from "next/link";

const links = [
  ["/listings","Unternehmen"], ["/kaufgesuche","Kaufgesuche"], ["/nachfolge-atlas","Deutschlandkarte"],
  ["/unternehmen-verkaufen","Unternehmen anbieten"], ["/unternehmenswert","Unternehmenswert"],
  ["/berater","Beratung"], ["/nachfolge-ratgeber","Ratgeber"], ["/pricing","Preise"], ["/blog","Blog"],
  ["/datenschutz","Datenschutz"], ["/agb","AGB"], ["/impressum","Impressum"],
];

export default function Footer() {
  return <footer className="fd-footer"><div className="fd-wrap">
    <Link href="/" className="fd-brand">Firmadeal</Link>
    <nav aria-label="Weitere Seiten">{links.map(([href,label])=><Link key={href} href={href}>{label}</Link>)}</nav>
    <a href="mailto:info@firmadeal.de">info@firmadeal.de</a>
  </div></footer>;
}
