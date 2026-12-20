import Link from "next/link";
export default function Footer() {
  return (
    <footer className="nach-foot">
      <div className="nach-wrap">
        <div>
          <Link href="/" className="nach-logo">
            <b>F</b>Firmadeal
          </Link>
          <p>
            Unternehmensnachfolge
            <br />
            in Deutschland, Österreich
            <br />
            und der Schweiz
          </p>
        </div>
        {[
          [
            "Übergeben",
            "Unternehmenswert",
            "/unternehmenswert",
            "Inserat erstellen",
            "/sell",
            "Nachfolger finden",
            "/kaufgesuche",
            "Preise",
            "/pricing",
          ],
          [
            "Übernehmen",
            "Unternehmen finden",
            "/listings",
            "Für Käufer",
            "/kaeufer",
            "Suchprofil erstellen",
            "/kaufgesuche/profil",
            "Ratgeber",
            "/blog",
          ],
          [
            "Firmadeal",
            "Mein Konto",
            "/dashboard",
            "Impressum",
            "/impressum",
            "Datenschutz",
            "/datenschutz",
            "AGB",
            "/agb",
          ],
        ].map(([label, ...links]) => (
          <div key={label}>
            <strong>{label}</strong>
            {links.map((name, i) =>
              i % 2 ? null : (
                <Link key={name} href={links[i + 1]}>
                  {name}
                </Link>
              ),
            )}
          </div>
        ))}
      </div>
    </footer>
  );
}
