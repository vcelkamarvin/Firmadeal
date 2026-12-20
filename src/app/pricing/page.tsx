import Link from "next/link";
export default function Pricing() {
  return (
    <div className="nach nach-eval">
      <div className="nach-wrap">
        <div>
          <p className="nach-label">Preise und Leistungen</p>
          <h1>Was kostet ein Inserat?</h1>
          <p>
            Die erste Bewertung, der Entwurf und die Vorschau sind kostenlos.
            Sie entscheiden erst nach der Vorschau, ob Sie veröffentlichen
            möchten.
          </p>
          <Link href="/unternehmenswert">Kostenlos bewerten →</Link>
        </div>
        <section className="nach-paper">
          <p className="nach-label">Testversion · ein Inserat</p>
          <h2>Einmalig 87 €</h2>
          <p>
            Testbetrag. Die AGB nennen zusätzlich Umsatzsteuer. Der verbindliche
            Endpreis ist noch offen. Hier findet kein echter Kauf statt.
          </p>
          <p>
            Ihr Inserat erscheint nach bestätigter Zahlung für bis zu 365 Tage
            in der öffentlichen Angebotsliste. Keine automatische Verlängerung,
            keine Verkaufsprovision. Eine Übernahme ist nicht garantiert.
          </p>
          <Link className="nach-btn" href="/sell">
            Entwurf anlegen
          </Link>
          <p>
            <Link href="/agb">AGB lesen →</Link>
          </p>
        </section>
      </div>
    </div>
  );
}
