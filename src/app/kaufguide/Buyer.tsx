import { Check } from "lucide-react";
import Paywall from "../ebook/Paywall";
import Request from "./Request";
import s from "./buyer.module.css";
import { BuyerBullets, BuyerChart } from "@/components/guide-de/Market";

const title = (us: boolean) =>
  us
    ? "How to Buy a Profitable Small Business"
    : "Ein profitables Unternehmen kaufen";
export default function Buyer({ us, free }: { us: boolean; free: boolean }) {
  const brand = us ? "Dealovr" : "Firmadeal";
  const offers = us ? "https://dealovr.vercel.app/businesses" : "/listings";
  const usBullets = [
    "Check the seller’s earnings against tax returns and bank deposits.",
    "Compare a bank loan with seller financing, payment by payment.",
    "Set a walk-away price before you make an offer.",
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
          {/* US integration slot: replace the US branch only; keep DE BuyerBullets. */}
          {us ? (
            <ul>
              {usBullets.map((b) => (
                <li key={b}>
                  <Check size={18} aria-hidden="true" />
                  {b}
                </li>
              ))}
            </ul>
          ) : <BuyerBullets />}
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
            <span>{us ? "48 pages · PDF" : free ? "48 Seiten · PDF" : "48 Seiten · PDF · Testkauf"}</span>
          </div>
          {free ? <Request us={us} /> : <Paywall us={us} buyer />}
          <a href="#example">
            {us ? "See the numbers ↓" : "Rechenbeispiel ansehen ↓"}
          </a>
        </div>
      </section>
      {/* US integration slot: replace the US example branch only; retain DE BuyerChart. */}
      {us ? (
        <section id="example" className={s.example}>
          <small>From the guide · Illustrative example</small>
          <h2>What’s left after the loan payments?</h2>
          <p>A $528,000 loan at 10% over 10 years costs about $83,731 a year. After loan payments and $70,000 in owner pay, $185,000 in available cash falls to $31,269 before tax. A 20% drop in seller’s discretionary earnings turns that into a $12,731 shortfall.</p>
          <p>Fictional figures for illustration only. No financing offer.</p>
          <a href={offers}>Compare businesses ↗</a>
        </section>
      ) : <BuyerChart />}
      <footer>
        <span>{brand}</span>
        <a href="/impressum">{us ? "Legal notice" : "Impressum"}</a>
        <a href="/datenschutz">{us ? "Privacy" : "Datenschutz"}</a>
      </footer>
    </article>
  );
}
