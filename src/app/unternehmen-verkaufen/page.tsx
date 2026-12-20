import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export const metadata:Metadata = {
  title:"Unternehmen auf Firmadeal anbieten",
  description:"Betrieb als Entwurf vorbereiten, Sichtbarkeit wählen und die Einreichung vor der Zahlung prüfen.",
  alternates:{canonical:"/unternehmen-verkaufen"},
};

export default function Page() {
  return <div className="fd-page">
    <header className="fd-wrap fd-page-head fd-wizard-head"><h1>Unternehmen verkaufen</h1>
      <p>Wenn Sie Ihren Betrieb zum ersten Mal verkaufen, starten Sie mit seinen Eckdaten und überlegen Sie, welche Übergabe zu Ihnen passt. Sie können den kostenlosen Entwurf jederzeit später fortsetzen.</p>
      <div className="fd-actions mt-5"><Link href="/sell?neu=1" className="fd-button">Neuen Entwurf starten <ArrowRight size={17}/></Link>
        <Link href="/sell" className="fd-button fd-button-outline">Entwurf fortsetzen</Link></div>
    </header>
    <div className="fd-wrap fd-detail fd-order">
      <section className="fd-card fd-form">
        <h2 className="fd-small-title">So funktioniert es</h2>
        <ol className="fd-entry-steps">
          <li><div><h3>Inserat vorbereiten</h3><p>Branche, Region und Eckdaten eintragen. Der Entwurf ist kostenlos.</p></div></li>
          <li><div><h3>Sichtbarkeit wählen</h3><p>Den Betrieb gezielt vorstellen oder ein anonymes Inserat zur Prüfung einreichen.</p></div></li>
          <li><div><h3>Vorschau und Leistung prüfen</h3><p>Sie sehen den Eintrag und die vollständige Leistung, bevor Sie zur Zahlung wechseln.</p></div></li>
          <li><div><h3>Anfragen im Konto bearbeiten</h3><p>Sie entscheiden, mit wem Sie über die Übergabe sprechen.</p></div></li>
        </ol>
      </section>
      <aside className="fd-card fd-form">
        <h2 className="fd-small-title">Was ist öffentlich?</h2>
        <dl className="fd-form">
          <div><dt><strong>Im Inserat bei Freigabe</strong></dt><dd>Titel, Beschreibung, Branche, Region, freigegebene Fotos und Ihre gewählten Eckdaten</dd></div>
          <div><dt><strong>Bleibt intern</strong></dt><dd>Firmenname, Stadt, Kontaktdaten und EBITDA</dd></div>
        </dl>
        <Link className="fd-text-link" href="/unternehmenswert">Unternehmenswert berechnen <ArrowRight size={16}/></Link>
        <Link className="fd-text-link" href="/kaufgesuche">Nachfolger und Investoren ansehen <ArrowRight size={16}/></Link>
        <Link className="fd-text-link" href="/nachfolge-ratgeber">Ratgeber für die erste Übergabe <ArrowRight size={16}/></Link>
      </aside>
    </div>
  </div>;
}
