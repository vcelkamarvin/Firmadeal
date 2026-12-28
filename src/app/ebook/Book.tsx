import Image from "next/image";
import { ArrowDown, Check } from "lucide-react";
import Paywall from "./Paywall";
import LeadForm, { BookView } from "./LeadForm";
import "./book.css";

export default function Book({
  free,
  mode = "closed",
}: {
  free: boolean;
  mode?: "sandbox" | "live" | "closed" | "drain";
}) {
  const open = mode === "live" || mode === "sandbox";
  const points = free
    ? [
        [
          "Was bleibt im Betrieb?",
          "Grenzen Sie den Verkauf ein und formulieren Sie ein anonymes Kurzprofil für Interessenten.",
        ],
        [
          "Was verdient die Firma ohne Sie?",
          "Rechnen Sie am Beispiel durch, wie sich eine neue Geschäftsführung auf den Gewinn auswirkt.",
        ],
        [
          "Wer kann übernehmen?",
          "Stellen Sie drei konkrete Fragen zu Finanzierung, Team und Zahlungsplan.",
        ],
      ]
    : [
        [
          "Eine Preisspanne herleiten",
          "Rechnen Sie Sondereffekte aus dem Gewinn heraus. Prüfen Sie, wie stark sich andere Annahmen auf Ihren Preis auswirken.",
        ],
        [
          "Die richtigen Käufer erkennen",
          "Mit 25 Fragen prüfen Sie, wer den Kauf finanzieren und den Betrieb weiterführen kann.",
        ],
        [
          "Zwei Angebote vergleichen",
          "Trennen Sie den sicheren Betrag bei Übergabe von Raten und erfolgsabhängigen Zahlungen.",
        ],
        [
          "Die Übergabe vorbereiten",
          "Nutzen Sie vier Fallbeispiele und einen 90-Tage-Plan für die nächsten Schritte.",
        ],
      ];
  return (
    <div className="bookDE">
      <header>
        <a className="bookLogo" href="/">
          Firmadeal
        </a>
        <a
          className="bookBtn"
          href={free || open ? "#anfordern" : "#leseprobe"}
        >
          {free ? "PDF für 0 €" : open ? "Zur Zahlung" : "Leseprobe"}{" "}
          <ArrowDown size={16} />
        </a>
      </header>
      <div className="bookHero">
        <div className="bookIntro">
          <p className="bookTag">
            {free ? "Kostenloser Kurzratgeber" : "Das E-Book für Inhaber"} ·
            Deutschland
          </p>
          <h1>
            Die eigene Firma
            <br />
            <em>gut</em> verkaufen.
          </h1>
          <p className="bookSub">
            {free
              ? "Was bleibt nach Ihrem Ausstieg übrig? Mit diesen drei Arbeitsblättern bereiten Sie das erste Käufergespräch vor."
              : "Welcher Käufer bietet mehr? So prüfen Sie den Kaufpreis, die Finanzierung und den Übergabeplan."}
          </p>
        </div>
        <div className="bookStage">
          <div className="bookCover">
            <Image
              src="/ebook-de/inhaber.webp"
              alt="KI-generiertes Titelmotiv eines Unternehmers mit einem Schlüssel"
              width={740}
              height={987}
              priority
              unoptimized
            />
            <div className="bookInk">
              <span>FIRMADEAL RESEARCH</span>
              <strong className={free ? "" : "bookLong"}>
                {free ? (
                  <>
                    Firma
                    <br />
                    verkaufen
                  </>
                ) : (
                  <>
                    Unternehmensverkauf
                    <br />
                    <i>&amp;</i> Nachfolge
                  </>
                )}
              </strong>
              <small>
                {free
                  ? "Drei Arbeitsblätter für Inhaber"
                  : "Kompaktausgabe 2027"}
              </small>
            </div>
            <b>{free ? "KURZRATGEBER" : "DEUTSCHLAND"}</b>
          </div>
        </div>
        <section id="anfordern" aria-label="Angebot">
          <div className="bookPrice">
            <strong>{free ? "0 €" : "38 €"}</strong>
            <span>{free ? "3 Seiten · PDF" : "48 Seiten · PDF"}</span>
            <small>
              {free ? "Kostenlos" : open ? "inkl. MwSt." : "Geplanter Preis"}
            </small>
          </div>
          <BookView variant={free ? "free" : "paid"} />
          {free ? <LeadForm /> : <Paywall mode={mode} />}
        </section>
      </div>
      <section className="bookInside">
        <p className="bookTag">Blick ins Buch</p>
        <h2>
          {free
            ? "Drei Fragen vor dem Verkauf"
            : "Vom ersten Preis bis zur Übergabe"}
        </h2>
        {points.map(([title, text]) => (
          <div className="bookPoint" key={title}>
            <Check aria-hidden size={22} />
            <div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          </div>
        ))}
        {!free && (
          <div id="leseprobe" className="bookSamples">
            {[14, 39].map((n) => (
              <a
                target="_blank"
                rel="noopener"
                key={n}
                href={"/ebook-de/page-" + n + ".webp"}
              >
                <Image
                  src={"/ebook-de/page-" + n + ".webp"}
                  width={400}
                  height={565}
                  alt=""
                  unoptimized
                />
                Seite {n} vergrößern ↗
              </a>
            ))}
          </div>
        )}
        <a
          className="bookBtn"
          href={free || open ? "#anfordern" : "/ebook/kostenlos"}
        >
          {free
            ? "Kurzratgeber kostenlos anfordern"
            : open
              ? "Zur Zahlung · 38 € ↑"
              : "Zum kostenlosen Kurzratgeber →"}
        </a>
        <details>
          <summary>
            {free
              ? "Was bekomme ich per E-Mail?"
              : "Wie erhalte ich das E-Book?"}
          </summary>
          <p>
            {free
              ? "Sie erhalten den Kurzratgeber als PDF-Anhang. Die vollständige Ausgabe mit 48 Seiten ist ein separates Angebot."
              : "Nach der Zahlung können Sie die PDF-Datei direkt hier im selben Browser herunterladen. Der Download ist einmalig für 24 Stunden verfügbar."}
          </p>
        </details>
        <details>
          <summary>Brauche ich ein Inserat?</summary>
          <p>
            Nein. Mit dem Ratgeber schließen Sie weder ein Inserat noch ein Abo
            ab. Wenn Sie schon so weit sind, können Sie{" "}
            <a href="/sell">hier ein Inserat vorbereiten</a>.
          </p>
        </details>
        <details>
          <summary>Wer steht hinter dem Ratgeber?</summary>
          <p>
            Firmadeal Research. Das Titelmotiv ist KI-generiert und zeigt eine
            fiktive Person. Die Beispiele dienen zur Orientierung und ersetzen
            kein individuelles Gutachten.
          </p>
        </details>
        <footer>
          <a href="/">Firmadeal.de</a>
          <a href="/impressum">Impressum</a>
          <a href="/datenschutz">Datenschutz</a>
        </footer>
      </section>
    </div>
  );
}
