import Link from "next/link";

export default function MissingListing() {
  return <div className="fd-page"><div className="fd-wrap fd-page-head">
    <h1>Dieses Inserat ist nicht verfügbar.</h1><p>Im Katalog finden Sie aktuell freigegebene Angebote.</p>
    <Link className="fd-button" href="/listings">Zum Unternehmenskatalog</Link>
  </div></div>;
}
