import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  Landmark,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import Recent from "@/components/Recent";
import Town from "@/components/Town";
import Rechner from "./unternehmenswert/Rechner";

export const metadata = {
  title: "Unternehmen verkaufen oder eine Nachfolge finden",
  alternates: { canonical: "https://www.firmadeal.de/" },
};
const faq = [
  [
    "Wer entscheidet über die Finanzierung?",
    "Über die Finanzierung entscheidet der jeweilige Finanzierungspartner. Informationen zu Programmen und Anlaufstellen finden Sie in der Förderdatenbank des Bundes und bei der KfW.",
  ],
  [
    "Was wird öffentlich sichtbar?",
    "Erst ein freigegebenes und bezahltes Inserat zeigt Titel, Branche, Region, Beschreibung und Übergabezeitraum. Wenn Sie Beschäftigtenzahl und Wunschpreis eintragen, sind auch diese sichtbar. Lassen Sie Namen, Adressen und erkennbare Einzelheiten weg. Auch ohne Namen kann ein Betrieb erkennbar sein.",
  ],
  [
    "Was bleibt privat?",
    "Die Bewertung läuft im Browser. Nur die Branche lässt sich auf Wunsch in den Entwurf übernehmen. Den Umsatz im Entwurf und Ihre Anmeldedaten enthält das öffentliche Inserat nicht.",
  ],
  [
    "Was kostet ein Inserat?",
    "Bewertung und Entwurf sind kostenlos. Für die Veröffentlichung fällt eine einmalige Gebühr an. Die Konditionen finden Sie unter Preise.",
  ],
  [
    "Wie finde ich jemanden für die Geschäftsführung?",
    "Unter „Nachfolger finden“ können Sie gezielt nach Personen suchen, die selbst die Geschäftsführung übernehmen möchten. Eine Kapitalbeteiligung allein sagt darüber nichts aus.",
  ],
];

export default function Home() {
  return (
    <div className="nach">
      <section className="nach-hero">
        <div className="nach-wrap">
          <div className="nach-intro">
            <p className="nach-label">Unternehmen übergeben</p>
            <h1>
              Wer führt Ihr Unternehmen <em>weiter?</em>
            </h1>
            <div className="nach-row nach-intents">
              <Link className="nach-btn" href="/listings">
                Unternehmen finden <ArrowUpRight size={17} />
              </Link>
              <Link className="nach-btn nach-outline" href="/sell">
                Unternehmen verkaufen
              </Link>
            </div>
            <div className="nach-row quick-links">
              <a href="#bewertung">Kostenlos bewerten ↓</a>
              <Link href="/kaufgesuche">Nachfolger finden →</Link>
            </div>
          </div>
          <Town />
        </div>
      </section>
      <section className="nach-wrap nach-section quick-list">
        <div className="nach-row split">
          <h2>Neu im Verkauf</h2>
          <Link href="/listings">
            Alle Angebote <ArrowRight size={18} />
          </Link>
        </div>
        <Recent />
      </section>
      <section id="bewertung" className="quick-calc">
        <div className="nach-wrap">
          <div>
            <p className="nach-label">Für Inhaber</p>
            <h2>Mit welchem Wert können Sie rechnen?</h2>
            <p>
              Geben Sie Ihre Branche und das bereinigte Jahresergebnis vor
              Zinsen, Steuern und Abschreibungen ein. Ihren Wunschpreis
              bestimmen Sie separat.
            </p>
            <Link href="/unternehmenswert">Zur Berechnungsmethode →</Link>
          </div>
          <div className="nach-paper">
            <Rechner compact />
          </div>
        </div>
      </section>
      <section className="nach-deep">
        <div className="nach-wrap nach-section">
          <p className="nach-label">Für Inhaber</p>
          <h2>Vom ersten Wert zur Übergabe</h2>
          <div className="nach-cols">
            {[
              [
                "Wert einordnen",
                "Branche und bereinigtes EBITDA reichen für eine erste Spanne. Ihren Wunschpreis legen Sie selbst fest.",
                "Kostenlos bewerten",
                "/unternehmenswert",
              ],
              [
                "Inserat vorbereiten",
                "Käufer sehen Branche, Region und Beschreibung. Prüfen Sie den Text auf erkennbare Details. Der separat erfasste Umsatz bleibt privat.",
                "Direkt zum Entwurf",
                "/sell",
              ],
              [
                "Inserat veröffentlichen",
                "Sie geben die Vorschau frei. Erst nach bestätigter Zahlung erscheint Ihr Inserat in der Angebotsliste.",
                "Zum Preis",
                "/pricing",
              ],
            ].map(([title, body, label, url], i) => (
              <article key={url}>
                <small>0{i + 1}</small>
                <h3>{title}</h3>
                <p>{body}</p>
                <Link href={url}>{label} →</Link>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="nach-wrap nach-section">
        <p className="nach-label">Für Käufer</p>
        <h2>Wie lässt sich die Übernahme finanzieren?</h2>
        <p>
          Prüfen Sie vor dem Kauf, wie viel Kapital nach der Übernahme für den
          laufenden Betrieb bleibt.
        </p>
        <div className="nach-cols">
          <article>
            <Building2 />
            <h3>Hausbank</h3>
            <p>
              Besprechen Sie Kaufpreis, Eigenmittel und den Kapitalbedarf für
              die ersten Monate.
            </p>
          </article>
          <article>
            <Landmark />
            <h3>Öffentliche Förderung</h3>
            <p>
              Prüfen Sie Förderprogramme und Antragsfristen vor
              Vertragsabschluss.
            </p>
            <a href="https://www.foerderdatenbank.de/">
              Förderdatenbank des Bundes ↗
            </a>
            <br />
            <a href="https://www.kfw.de/inlandsfoerderung/Unternehmen/Gr%C3%BCndung-und-Nachfolge/Nachfolge/">
              KfW zur Nachfolge ↗
            </a>
          </article>
          <article>
            <ShieldCheck />
            <h3>Bürgschaft</h3>
            <p>
              Fehlen Sicherheiten? Informieren Sie sich über Bürgschaften in
              Ihrem Bundesland.
            </p>
            <a href="https://www.vdb-info.de/">
              Verband Deutscher Bürgschaftsbanken ↗
            </a>
          </article>
        </div>
      </section>
      <aside className="nach-wrap quick-guide">
        <div>
          <p className="nach-label">Ratgeber</p>
          <h3>Eine Übergabe vorbereiten</h3>
        </div>
        <Link href="/blog">Alle Beiträge lesen →</Link>
      </aside>
      <section className="nach-wrap nach-section nach-faq">
        <div>
          <p className="nach-label">Häufige Fragen</p>
          <h2>Vor dem Inserieren</h2>
          <Link href="/pricing">Preise und Leistungen →</Link>
        </div>
        <div>
          {faq.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
