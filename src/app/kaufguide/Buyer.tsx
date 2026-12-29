import { Check } from "lucide-react";
import Paywall from "../ebook/Paywall";
import Request from "./Request";
import s from "./buyer.module.css";

const title = (us: boolean) =>
  us
    ? "How to Buy a Profitable Small Business"
    : "Ein profitables Unternehmen kaufen";
export default function Buyer({ us, free }: { us: boolean; free: boolean }) {
  const brand = us ? "Dealovr" : "Firmadeal";
  const offers = us ? "https://dealovr.vercel.app/businesses" : "/listings";
  const bullets = us
    ? [
        "Check the seller’s earnings against tax returns and bank deposits.",
        "Compare a bank loan with seller financing, payment by payment.",
        "Set a walk-away price before you make an offer.",
      ]
    : [
        "Gewinn prüfen und einen realistischen Unternehmerlohn abziehen.",
        "Eigenkapital, Bankkredit und Verkäuferdarlehen kombinieren.",
        "Berechnen, welchen Kaufpreis der Betrieb auch bei weniger Gewinn trägt.",
      ];
  return (
    <article
      className={s.wrap}
      lang={us ? "en-US" : "de-DE"}
      data-market={us ? "us" : "de"}
      data-guide="buyer"
      data-variant={free ? "free" : "paid"}
    >
      <header>
        <a href={us ? "https://dealovr.vercel.app/" : "/"}>{brand}</a>
        <a href={offers}>
          {us ? "Browse businesses ↗" : "Unternehmen ansehen ↗"}
        </a>
      </header>
      <section className={s.hero}>
        <div className={s.intro}>
          <small>
            {us
              ? "Buyer’s guide · United States"
              : "Kaufleitfaden · Deutschland"}
          </small>
          <h1>
            {us ? (
              <>
                What can you <em>afford</em> to pay for a business?
              </>
            ) : (
              <>
                Wie viel darf ein Unternehmen <em>kosten?</em>
              </>
            )}
          </h1>
          <ul>
            {bullets.map((b) => (
              <li key={b}>
                <Check size={18} aria-hidden="true" />
                {b}
              </li>
            ))}
          </ul>
        </div>
        <figure>
          <div className={s.cover}>
            <small>
              {brand} · {us ? "Buyer’s guide" : "Kaufleitfaden"}
            </small>
            <strong>{title(us)}</strong>
            <div
              role="img"
              aria-label={
                us
                  ? "AI illustration of a fictional business owner"
                  : "KI-Illustration eines fiktiven Unternehmers"
              }
            />
          </div>
          <figcaption>
            {us
              ? "AI illustration · Fictional owner"
              : "KI-Illustration · Fiktiver Unternehmer"}
          </figcaption>
        </figure>
        <div className={s.action}>
          <div className={s.price}>
            <b>{free ? (us ? "Free" : "Kostenlos") : us ? "$19.99" : "38 €"}</b>
            <span>{us ? "48 pages · PDF" : "48 Seiten · PDF"}</span>
          </div>
          {free ? <Request us={us} /> : <Paywall us={us} buyer />}
          <a href="#example">
            {us ? "See the numbers ↓" : "Rechenbeispiel ansehen ↓"}
          </a>
        </div>
      </section>
      <section id="example" className={s.example}>
        <small>
          {us
            ? "From the guide · Illustrative example"
            : "Aus dem Leitfaden · Modellrechnung"}
        </small>
        <h2>
          {us
            ? "What’s left after the loan payments?"
            : "Was bleibt nach den Kreditraten?"}
        </h2>
        <p>
          {us
            ? "A $528,000 loan at 10% over 10 years costs about $83,731 a year. After loan payments and $70,000 in owner pay, $185,000 in available cash falls to $31,269 before tax. A 20% drop in seller’s discretionary earnings turns that into a $12,731 shortfall."
            : "Ein Kaufpreis von 400.000 € plus Nebenkosten und Startreserve ergibt einen Kapitalbedarf von 450.000 €. Nach dem Schuldendienst bleiben im Beispiel jährlich 39.246 €. Sinkt das EBITDA um 35 %, fehlen 11.504 € für die Raten."}
        </p>
        <p>
          {us
            ? "Fictional figures for illustration only. No financing offer."
            : "Fiktive Zahlen zur Orientierung. Kein Finanzierungsangebot."}
        </p>
        <a href={offers}>
          {us ? "Compare businesses ↗" : "Angebote vergleichen ↗"}
        </a>
      </section>
      <footer>
        <span>{brand}</span>
        <a href="/impressum">{us ? "Legal notice" : "Impressum"}</a>
        <a href="/datenschutz">{us ? "Privacy" : "Datenschutz"}</a>
      </footer>
    </article>
  );
}
