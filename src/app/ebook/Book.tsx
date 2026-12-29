import Image from "next/image";
import { ArrowDown, Check } from "lucide-react";
import Paywall from "./Paywall";
import LeadForm, { BookView } from "./LeadForm";
import "./book.css";
import { SellerChart, SellerPlan } from "@/components/guide-de/Market";

export default function Book({ free }: { free: boolean }) {
  const open = !free;
  const points = [
    [
      "Eine Preisspanne herleiten",
      "Rechnen Sie Sondereffekte aus dem Gewinn heraus. Prüfen Sie, wie stark sich andere Annahmen auf Ihren Preis auswirken.",
    ],
    [
      "Die richtigen Käufer erkennen",
      "Prüfen Sie, wer den Kauf finanzieren und den Betrieb fachlich weiterführen kann.",
    ],
    [
      "Zwei Angebote vergleichen",
      "Trennen Sie die Zahlung bei Übergabe von Raten und erfolgsabhängigen Zahlungen.",
    ],
    [
      "Die Übergabe vorbereiten",
      "Klären Sie den Zeitplan, die Aufgabenverteilung und den Zugang zu vertraulichen Unterlagen.",
    ],
  ];
  return (
    <div className="bookDE" lang="de-DE">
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
          <ul className="bookBenefits">
            <li>
              <Check aria-hidden size={17} />{" "}
              <span>
                <strong>Den Verkauf in 90 Tagen vorbereiten.</strong> Zahlen, Unterlagen und Suchprofil strukturieren.
              </span>
            </li>
            <li>
              <Check aria-hidden size={17} />{" "}
              <span>
                <strong>Eine belastbare Preisspanne herleiten.</strong> Den Gewinn bereinigen und Branchenwerte vergleichen.
              </span>
            </li>
            <li>
              <Check aria-hidden size={17} />{" "}
              <span>
                <strong>Passende Nachfolger finden und prüfen.</strong> Erfahrung, Finanzierung und Fortführung beurteilen.
              </span>
            </li>
          </ul>
        </div>
        <figure className="bookStage">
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
          <figcaption className="bookCaption">
            KI-generiertes Titelmotiv · fiktive Person
          </figcaption>
        </figure>
        <section id="anfordern" aria-label="Angebot">
          <div className="bookPrice">
            <strong>{free ? "0 €" : "38 €"}</strong>
            <span>48 Seiten · PDF</span>
            <small>{free ? "Kostenlos" : "Stripe-Testpreis"}</small>
          </div>
          <BookView variant={free ? "free" : "paid"} />
          {free ? <LeadForm /> : <Paywall />}
          <a className="bookSampleLink" href="#leseprobe">
            Marktvergleich und 90-Tage-Plan ↓
          </a>
        </section>
      </div>
      <div className="bookDeMarketAnchor" id="leseprobe">
        <SellerChart />
      </div>
      <section className="bookInside">
        <SellerPlan />
        <p className="bookTag">Blick ins Buch</p>
        <h2>Vom ersten Preis bis zur Übergabe</h2>
        <p className="bookProof">
          <strong>Fiktives Rechenbeispiel</strong> Bei 500.000 € Kaufpreis und
          150.000 € späteren Raten fließen bei Übergabe 350.000 €. Das zweite Angebot: 460.000 € Kaufpreis, davon 60.000 € in Raten.
          Bei Übergabe fließen 400.000 € – also 50.000 € mehr. Vor Steuern und Kosten.
        </p>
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
          <div className="bookSamples">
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
              : "Nach erfolgreicher Testzahlung können Sie die 48 Seiten als PDF herunterladen. Es wird kein Geld abgebucht."}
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
