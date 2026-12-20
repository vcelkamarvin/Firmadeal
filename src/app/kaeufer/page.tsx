import Link from "next/link";
export const metadata = {
  title: "Unternehmen kaufen und ein Suchprofil erstellen",
  description:
    "Angebote vergleichen und die eigene Suche nach einer Unternehmensnachfolge beschreiben.",
  alternates: { canonical: "https://www.firmadeal.de/kaeufer" },
};
export default function Buyers() {
  return (
    <div className="nach nach-eval">
      <div className="nach-wrap">
        <div>
          <p className="nach-label">Für Käufer</p>
          <h1>Welcher Betrieb passt zu Ihnen?</h1>
          <p>
            Vergleichen Sie Branche, Standort und Übergabezeitraum. Ein
            genannter Kaufpreis ist eine Preisvorstellung. Prüfen Sie die
            Finanzierung separat.
          </p>
          <Link className="nach-btn" href="/listings">
            Unternehmen finden →
          </Link>
        </div>
        <section className="nach-paper">
          <h2>Gesucht wird …</h2>
          <p>
            Legen Sie im Konto ein Suchprofil an. Beschreiben Sie, wie Sie den
            Betrieb weiterführen möchten. Ihr Budget kann offenbleiben.
          </p>
          <p>
            Erst nach Ihrer Zustimmung erscheint die Profilkarte. Ihre
            Kontaktdaten bleiben privat. Kontaktwünsche sehen Sie in „Meine
            Anfragen“.
          </p>
          <Link href="/kaufgesuche/profil">Suchprofil erstellen →</Link>
        </section>
      </div>
    </div>
  );
}
