import { BuyerBullets as USBuyerBullets, BuyerChart as USBuyerChart } from "@/components/guide-us/Market";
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
          {us ? <USBuyerBullets /> : <BuyerBullets />}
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
      {us ? <USBuyerChart /> : <BuyerChart />}
      <footer>
        <span>{brand}</span>
        <a href="/impressum">{us ? "Legal notice" : "Impressum"}</a>
        <a href="/datenschutz">{us ? "Privacy" : "Datenschutz"}</a>
      </footer>
    </article>
  );
}
