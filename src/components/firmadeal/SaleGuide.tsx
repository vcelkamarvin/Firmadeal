import Link from "next/link";
import { ArrowRight } from "lucide-react";

const steps = [
  { title:"Zahlen zusammentragen", text:"Halten Sie Umsatz, Betriebsergebnis und Teamgröße bereit. Die Wertspanne hilft Ihnen, eine erste Preisvorstellung zu entwickeln.",
    href:"/unternehmenswert", label:"Unternehmenswert berechnen" },
  { title:"Angebot vorbereiten", text:"Beschreiben Sie Ihren Betrieb und wählen Sie, wer ihn sehen darf. Sie prüfen den kostenlosen Entwurf vor der Einreichung.",
    href:"/sell?neu=1", label:"Entwurf starten" },
  { title:"Mit Interessenten sprechen", text:"Interessenten schreiben Ihnen im Firmadeal-Konto. Danach entscheiden Sie, mit wem Sie ein Gespräch führen und welche Unterlagen Sie teilen.",
    href:"/kaufgesuche", label:"Kaufgesuche ansehen" },
];

export function SaleGuide() {
  return <section className="fd-wrap fd-start-section fd-sale-guide" id="ablauf" aria-labelledby="ablauf-titel">
    <header className="fd-start-section-head">
      <div><h2 id="ablauf-titel">So läuft der Unternehmensverkauf ab</h2>
      <p>Wenn Sie zum ersten Mal verkaufen, können Sie hier den Wert einschätzen, Ihren Betrieb vertraulich vorstellen und passende Interessenten kennenlernen.</p></div>
      <Link className="fd-text-link" href="/unternehmen-verkaufen">Ablauf im Detail <ArrowRight size={17}/></Link>
    </header>
    <ol className="fd-sale-guide-steps">{steps.map((step)=><li className="fd-card fd-form" key={step.href}>
      <h3>{step.title}</h3><p>{step.text}</p>
      <Link className="fd-text-link" href={step.href}>{step.label} <ArrowRight size={15}/></Link>
    </li>)}</ol>
    <div className="fd-guide-questions">
      <details><summary>Was sehen Interessenten?</summary><p>Bei einem freigegebenen öffentlichen Inserat sehen sie Ihre anonyme Beschreibung, Branche und Region sowie freigegebene Eckdaten und Fotos. Lassen Sie Firmennamen und Kontaktdaten im Text und auf Bildern weg. Bei einer gezielten Vorstellung wählen Sie den Empfänger selbst.</p></details>
      <details><summary>Was kostet ein Inserat?</summary><p>Die Berechnung und der Entwurf sind kostenlos. Die Einreichung kostet einmalig 87 € insgesamt. Sie sehen die Vorschau und den Preis, bevor Sie die Zahlung bestätigen.</p></details>
      <details><summary>Wie geht es nach dem ersten Kontakt weiter?</summary><p>Klären Sie, ob Erfahrung, Budget und Zeitplan passen. Vor der Weitergabe vertraulicher Unterlagen können Sie eine Vertraulichkeitsvereinbarung abschließen. Für Kaufvertrag und Steuern ziehen Sie bei Bedarf Ihre eigenen Berater hinzu.</p></details>
    </div>
  </section>;
}
