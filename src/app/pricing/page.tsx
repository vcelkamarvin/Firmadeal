import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SellerPackage, SellerExpectations } from "@/components/firmadeal/SellerOffer";
import NewsletterForm from "./NewsletterForm";
import "../sale-shell.css";

const questions = [
  { question: "Was kann ich kostenlos ausprobieren?", answer: "Berechnen Sie den Firmenwert, sehen Sie sich Kaufgesuche an und erstellen Sie Ihren Entwurf. Die Vorschau zeigt, was Käufer später sehen." },
  { question: "Wann zahle ich die 87 €?", answer: "Erst im dritten Schritt, nach der Vorschau. Die Laufzeit beträgt 365 Tage. Das Inserat verlängert sich nicht automatisch." },
  { question: "Wann ist mein Inserat sichtbar?", answer: "Öffentliche Inserate erscheinen nach der Freigabe im Katalog. Bei einem privaten Inserat wählen Sie selbst, wem Sie es vorstellen." },
  { question: "Wie bleibe ich vertraulich?", answer: "Die Felder für Firmenname, Stadt, E-Mail, Telefon und EBITDA bleiben intern. Lassen Sie Namen und Kontaktdaten auch in der Beschreibung und auf Ihren Fotos weg." },
  { question: "Was kostet ein Kaufgesuch?", answer: "Ein Kaufgesuch ist kostenlos. Nach der Freigabe ist es 90 Tage sichtbar. Angebote finden Sie in Ihrem Konto unter „Nachrichten“." },
];

export default function PricingPage() {
  return <div className="fd-page fd-sale-shell">
    <section className="fd-sale-band fd-pricing-offer">
      <div className="fd-wrap fd-sale-split">
        <header className="fd-sale-heading">
          <h1>365 Tage inserieren. <em>Einmalig 87 €.</em></h1>
          <p>Erstellen Sie Ihren Entwurf kostenlos. Sie entscheiden vor der Zahlung, ob Sie öffentlich suchen oder einzelne Käufer ansprechen.</p>
          <div className="fd-sale-offer">
            <SellerPackage/>
            <Link href="/sell" className="fd-button">Kostenlosen Entwurf starten <ArrowRight size={17} aria-hidden="true"/></Link>
          </div>
        </header>
        <aside className="fd-pricing-expectations" id="pricing-reach">
          <SellerExpectations/>
          <Link href="/kaufgesuche" className="fd-text-link">Wer sucht einen Betrieb? <ArrowRight size={16} aria-hidden="true"/></Link>
        </aside>
      </div>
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
