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
  { icon: ClipboardList, title: "Inserat vorbereiten", copy: "Beschreiben Sie Ihren Betrieb, ergänzen Sie Fotos und legen Sie Ihren Wunschpreis fest. Den Entwurf können Sie später fortsetzen." },
  { icon: EyeOff, title: "Sichtbarkeit wählen", copy: "Stellen Sie Ihren Betrieb ausgewählten Interessenten vor oder reichen Sie ein öffentliches Inserat zur Prüfung ein." },
  { icon: MessagesSquare, title: "Mit Käufern sprechen", copy: "Anfragen zum öffentlichen Inserat kommen per E-Mail. Sie entscheiden, wem Sie antworten." },
];

export default async function Page() {
  const guides = await publishedSellerGuides();
  return <div className="fd-page fd-sale-shell">
    <section className="fd-sale-band">
      <div className="fd-wrap fd-sale-split">
        <header className="fd-sale-heading">
          <h1>So verkaufen Sie <em>Ihr Unternehmen.</em></h1>
          <p>Starten Sie kostenlos. Erst nach der Vorschau zahlen Sie einmalig 87 € für ein Jahr.</p>
          <div className="fd-actions">
            <Link href="/sell" className="fd-button">Inserat erstellen <ArrowRight size={17} aria-hidden="true"/></Link>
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
      <h2>Vom Entwurf zur ersten Anfrage</h2>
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
        <p>Sie prüfen die Vorschau und stimmen der gewünschten Sichtbarkeit vor der Einreichung zu.</p>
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
