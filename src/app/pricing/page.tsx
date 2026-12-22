import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SellerPackage, SellerReach } from "@/components/firmadeal/SellerOffer";
import NewsletterForm from "./NewsletterForm";
import "../sale-shell.css";

const questions = [
  { question: "Was brauche ich für den Entwurf?", answer: "Beginnen Sie mit Branche, Übergabeart und Beschreibung. Fotos, Kaufpreis und Angaben zu Umsatz oder Team können Sie ergänzen. Die Vorschau schlägt einen Titel vor." },
  { question: "Welche Informationen sieht ein Käufer?", answer: "Ein freigegebenes Inserat zeigt zum Beispiel Titel, Region, Beschreibung und freigegebene Fotos. Firmenname, Stadt, Kontaktdaten und EBITDA bleiben intern." },
  { question: "Wann zahle ich?", answer: "Sie können den Entwurf kostenlos erstellen und die Vorschau prüfen. Bei Einreichung zahlen Sie einmalig 87 € Gesamtpreis. Es gibt kein Abo und keine Verkaufsprovision." },
  { question: "Was passiert nach der Zahlung?", answer: "Bei öffentlicher Sichtbarkeit geht das Inserat zur Prüfung. Bei privater Sichtbarkeit wählen Sie im Konto, wem Sie es vorstellen. Anfragen erscheinen im Firmadeal-Postfach." },
];

export default function PricingPage() {
  return <div className="fd-page fd-sale-shell">
    <section className="fd-sale-band">
      <div className="fd-wrap fd-sale-split">
        <header className="fd-sale-heading">
          <h1>Was kostet ein Inserat?</h1>
          <p>Bereiten Sie Ihr Inserat kostenlos vor. Den Gesamtpreis zahlen Sie einmalig, wenn Sie den Betrieb einreichen.</p>
          <Link className="fd-text-link" href="/unternehmen-verkaufen">So funktioniert der Verkauf <ArrowRight size={16} aria-hidden="true"/></Link>
        </header>
        <div className="fd-sale-offer">
          <SellerPackage/>
          <p className="fd-sale-note">Gesamtpreis einschließlich gegebenenfalls anfallender Umsatzsteuer.</p>
          <Link href="/sell" className="fd-button">Inserat vorbereiten <ArrowRight size={17} aria-hidden="true"/></Link>
        </div>
      </div>
    </section>
    <section className="fd-wrap fd-sale-section fd-sale-split fd-sale-information" aria-labelledby="pricing-reach">
      <div><h2 id="pricing-reach">Mit wem können Sie sprechen?</h2>
        <p>Sehen Sie, welche Betriebe Unternehmer, Investoren und andere Nachfolger suchen. Antworten auf Ihr Inserat finden Sie im Firmadeal-Postfach.</p>
        <Link href="/kaufgesuche" className="fd-text-link">Kaufgesuche ansehen <ArrowRight size={16} aria-hidden="true"/></Link>
      </div>
      <SellerReach/>
    </section>
    <section className="fd-wrap fd-sale-section fd-sale-faq" aria-labelledby="pricing-faq">
      <h2 id="pricing-faq">Häufige Fragen</h2>
      {questions.map(({ question, answer }) => <details key={question}>
        <summary>{question}</summary><p>{answer}</p>
      </details>)}
    </section>
    <section className="fd-sale-band fd-sale-newsletter">
      <div className="fd-wrap fd-sale-split">
        <div><h2>Neue Kaufgesuche per E-Mail</h2><p>Kostenlos und jederzeit abmeldbar.</p></div>
        <NewsletterForm/>
      </div>
    </section>
  </div>;
}
