import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ClipboardList, EyeOff, MessagesSquare } from "lucide-react";
import { SellerPackage } from "@/components/firmadeal/SellerOffer";
import { publishedSellerGuides, SellerGuides } from "@/components/firmadeal/SellerGuides";
import "../sale-shell.css";

export const metadata: Metadata = {
  title: "Unternehmen verkaufen und Nachfolger finden",
  description: "Bereiten Sie Ihr Firmeninserat kostenlos vor. Finden Sie passende Kaufgesuche und entscheiden Sie, wie Sie Ihren Betrieb vorstellen. Einmalig 87 € bei Einreichung.",
  alternates: { canonical: "/unternehmen-verkaufen" },
};

const steps = [
  { icon: ClipboardList, title: "Inserat vorbereiten", copy: "Wählen Sie Branche, Region und Übergabeart. Beschreiben Sie in wenigen Sätzen, womit Ihr Betrieb Geld verdient." },
  { icon: EyeOff, title: "Fotos und Preis ergänzen", copy: "Zeigen Sie bis zu 12 Fotos. Sie können einen Preis angeben oder ihn erst im Gespräch nennen." },
  { icon: MessagesSquare, title: "Vorschau prüfen und bezahlen", copy: "Wählen Sie privat oder öffentlich. Für 87 € bleibt Ihr Inserat 365 Tage gültig. Öffentliche Angebote prüfen wir vor der Freigabe." },
];

export default async function Page() {
  const guides = await publishedSellerGuides();
  return <div className="fd-page fd-sale-shell">
    <section className="fd-sale-band">
      <div className="fd-wrap fd-sale-split">
        <header className="fd-sale-heading">
          <h1>Wer übernimmt <em>Ihren Betrieb?</em></h1>
          <p>Prüfen Sie zuerst, wer in Ihrer Region sucht. Mit einem Inserat können Sie Ihren Betrieb gezielt vorstellen oder öffentlich anbieten.</p>
          <div className="fd-actions">
            <Link href="/sell" className="fd-button">Entwurf kostenlos starten <ArrowRight size={17} aria-hidden="true"/></Link>
            <Link href="/unternehmenswert" className="fd-button fd-button-outline">Wert berechnen</Link>
          </div>
          <Link className="fd-text-link" href="/kaufgesuche">Kaufgesuche ansehen <ArrowRight size={16} aria-hidden="true"/></Link>
        </header>
        <div className="fd-sale-offer">
          <SellerPackage/>
          <Link className="fd-text-link" href="/pricing">Preise und Leistungen <ArrowRight size={16} aria-hidden="true"/></Link>
        </div>
      </div>
    </section>
    <section className="fd-wrap fd-sale-section" id="ablauf">
      <h2>In drei Schritten zum Inserat</h2>
      <ol className="fd-sale-steps">
        {steps.map(({ icon: Icon, title, copy }) => <li key={title}>
          <Icon size={23} strokeWidth={1.7} aria-hidden="true"/>
          <h3>{title}</h3>
          <p>{copy}</p>
        </li>)}
      </ol>
    </section>
    <section className="fd-wrap fd-sale-section fd-sale-split fd-sale-privacy" aria-labelledby="seller-privacy-title">
      <div><h2 id="seller-privacy-title">Was erfahren Käufer über Ihren Betrieb?</h2>
        <p>Lassen Sie Namen und Kontaktdaten in Texten und auf Fotos weg, wenn Sie diskret verkaufen möchten.</p>
        <Link className="fd-text-link" href="/nachfolge-ratgeber">Ratgeber für die erste Übergabe <ArrowRight size={16} aria-hidden="true"/></Link>
      </div>
      <dl>
        <div><dt>Im Inserat nach Freigabe</dt><dd>Titel, Beschreibung, Branche, Region, freigegebene Fotos und Ihre gewählten Eckdaten.</dd></div>
        <div><dt>Bleibt intern</dt><dd>Firmenname, Stadt, Kontaktdaten und EBITDA.</dd></div>
      </dl>
    </section>
    <SellerGuides className="fd-wrap fd-sale-section" guides={guides}/>
  </div>;
}
