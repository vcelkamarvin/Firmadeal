import Offer from "./Offer";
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
  mode?: "simulation" | "sandbox" | "live" | "closed" | "drain";
}) {
  const open = mode === "simulation" || mode === "live" || mode === "sandbox";
  const points = [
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
          {free ? "PDF für 0 €" : open ? "Zum Zahlungstest" : "Leseprobe"}{" "}
          <ArrowDown size={16} />
        </a>
      </header>
      <div className="bookHero">
        <div className="bookIntro">
          <p className="bookTag">
            {free ? "Kostenloses E-Book" : "Das E-Book für Inhaber"} ·
            Deutschland
          </p>
          <h1>
            Die eigene Firma
            <br />
            <em>gut</em> verkaufen.
          </h1>
          <p className="bookSub">
            Welcher Käufer bietet mehr? So prüfen Sie den Kaufpreis, die
            Finanzierung und den Übergabeplan.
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
              <strong className="bookLong">
                Unternehmensverkauf
                <br />
                <i>&amp;</i> Nachfolge
              </strong>
              <small>Kompaktausgabe 2027</small>
            </div>
            <b>DEUTSCHLAND</b>
          </div>
        </div>
        <section id="anfordern" aria-label="Angebot">
          <div className="bookPrice">
            <strong>{free ? "0 €" : "38 €"}</strong>
            <span>48 Seiten · PDF</span>
            <small>
              {free
                ? "Kostenlos"
                : mode === "simulation"
                  ? "Testpreis"
                  : open
                    ? "inkl. MwSt."
                    : "Geplanter Preis"}
            </small>
          </div>
          <BookView variant={free ? "free" : "paid"} />
          {free ? (
            <LeadForm />
          ) : mode === "simulation" ? (
            <Offer us={false} free={false} />
          ) : (
            <Paywall mode={mode} />
          )}
        </section>
      </div>
      <section className="bookInside">
        <p className="bookTag">Blick ins Buch</p>
        <h2>Vom ersten Preis bis zur Übergabe</h2>
        {points.map(([title, text]) => (
          <div className="bookPoint" key={title}>
            <Check aria-hidden size={22} />
            <div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          </div>
        ))}
        {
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
        }
        <a
          className="bookBtn"
          href={free || open ? "#anfordern" : "/ebook/kostenlos"}
        >
          {free
            ? "E-Book kostenlos anfordern"
            : open
              ? "Zum Zahlungstest · 38 € ↑"
              : "Zum kostenlosen E-Book →"}
        </a>
        <details>
          <summary>
            {free
              ? "Was bekomme ich per E-Mail?"
              : "Wie erhalte ich das E-Book?"}
          </summary>
          <p>
            {free
              ? "Sie erhalten die vollständige Ausgabe „Unternehmensverkauf & Nachfolge“ als PDF-Anhang. Alle 48 Seiten sind kostenlos."
              : "Im Test können Sie die vollständige Ausgabe direkt herunterladen. Es wird kein Geld abgebucht."}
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
