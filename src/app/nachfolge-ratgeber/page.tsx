import type { Metadata } from "next";
import Link from "next/link";
import { guides } from "@/data/firmadeal/guides";

export const metadata:Metadata = {title:"Ratgeber zur Betriebsübergabe",description:"Welche Unterlagen, Entscheidungen und Gespräche für eine Betriebsübergabe erforderlich sind.",alternates:{canonical:"/nachfolge-ratgeber"}};

export default function Page() {
  return <div className="fd-page fd-guide"><header className="fd-wrap fd-page-head">
    <h1>Eine Betriebsübergabe vorbereiten</h1><p>Entscheidungen und Unterlagen für das erste Gespräch mit potenziellen Nachfolgern.</p>
  </header><div className="fd-wrap fd-detail"><article className="fd-card fd-prose">
    <h2>Ziele und Übergabeform klären</h2><p>Legen Sie fest, wann Sie die operative Leitung abgeben möchten, wie lange Sie die Einarbeitung begleiten können und ob Sie alle Anteile übertragen wollen.</p>
    <h2>Unterlagen für das Gespräch</h2><ul><li>Abschlüsse der letzten drei Jahre und aktuelle betriebswirtschaftliche Auswertung</li><li>Übersicht über Kundenkonzentration, wiederkehrende Verträge und personelle Schlüsselrollen</li><li>Investitionsbedarf, Miet- und Leasingverträge und erforderliche Betriebsgenehmigungen</li><li>Arbeitsplan für Einarbeitung und Übergabe der Aufgaben</li></ul>
    <h2>Vertraulichkeit vereinbaren</h2><p>Für den Erstkontakt reichen Eckdaten. Stimmen Sie mit Ihrer Beratung ab, wann Sie identifizierende Informationen, Verträge und Finanzunterlagen vertraulich weitergeben.</p>
  </article><aside className="fd-card fd-form"><h2 className="fd-small-title">Nächste Schritte</h2>
    <Link className="fd-text-link" href="/kaufgesuche">Nachfolger finden</Link>
    <Link className="fd-text-link" href="/unternehmenswert">Unternehmenswert berechnen</Link>
    <Link className="fd-text-link" href="/berater">Beratung und Finanzierung</Link>
    <Link className="fd-button" href="/sell">Entwurf beginnen</Link>
  </aside></div><section className="fd-wrap fd-home-section">
    <div className="fd-section-head"><h2>Branchen und Regionen</h2></div>
    <div className="fd-three">{Object.entries(guides).map(([id,guide]) => <Link className="fd-card fd-tool" key={id} href={`/nachfolge-ratgeber/${id}`}><h3>{guide.title}</h3><p>{guide.intro}</p></Link>)}</div>
  </section></div>;
}
