import Image from "next/image";
import { SellerBullets, SellerChart } from "@/components/guide-us/Market";
import GuideEvents from "./GuideEvents";
import s from "./guide.module.css";
export default function Edition({ free }: { free: boolean }) {
  return (
    <div lang="en-US" className={s.root}>
      <header>
        <a href="https://dealovr.vercel.app/">Dealovr</a>
        <a href="https://dealovr.vercel.app/sell">Start a draft ↗</a>
      </header>
      <div>
        <section className={s.hero}>
          <div className={s.copy}>
            <small className={s.eyebrow}>
              {free
                ? "FREE U.S. SELLER’S FIELD GUIDE"
                : "U.S. SELLER’S FIELD GUIDE"}
            </small>
            <h1>
              Sell your business <em>on your terms.</em>
            </h1>
            <SellerBullets />
            <div className={s.offer} id="offer">
              <strong>{free ? "Free" : "$19.99"}</strong> · 48 pages · PDF
              <GuideEvents free={free} />
            </div>
            <a href="#us-seller-market">See sale prices and your 90-day plan ↓</a>
          </div>
          <figure className={s.stage}>
            <div className={s.book}>
              <Image
                src="/ebook-de/inhaber.webp"
                alt="AI-generated illustration of a fictional business owner holding a key"
                width={740}
                height={987}
                priority
                unoptimized
              />
              <div className={s.ink}>
                <span>DEALOVR</span>
                <strong>
                  Selling Your <i>Business</i>
                </strong>
                <small>A field guide for small business owners</small>
              </div>
              <b>U.S. EDITION</b>
            </div>
            <figcaption className={s.caption}>
              AI-generated cover illustration of a fictional person
            </figcaption>
          </figure>
        </section>
        <SellerChart />
        <section id="sample" className={s.inside}>
          <small>PAGE 31 / FICTIONAL EXAMPLE</small>
          <h2>Which offer meets your $400,000 cash goal?</h2>
          <p>
            A Raleigh cleaning company serves 18 offices. Its owner needs
            $400,000 at closing, before debt, fees and taxes.
          </p>
          <table>
            <thead>
              <tr>
                <th>Terms</th>
                <th>Offer A</th>
                <th>Offer B</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th>Price</th>
                <td>$480,000</td>
                <td>$510,000</td>
              </tr>
              <tr>
                <th>Seller note</th>
                <td>$60,000</td>
                <td>$160,000</td>
              </tr>
              <tr>
                <th>Cash at closing</th>
                <td>$420,000</td>
                <td>$350,000</td>
              </tr>
            </tbody>
          </table>
          <p>
            Offer A puts $70,000 more in the owner’s hands on day one. To meet
            the same goal with B, reduce the note to $110,000.
          </p>
          <h2>Inside the guide</h2>
          <ul>
            <li>Calculate owner earnings and a working price range.</li>
            <li>Screen buyers with 25 questions.</li>
            <li>
              Work through four cases, from retail inventory to IT contracts.
            </li>
            <li>Use four worksheets to plan your sale and compare offers.</li>
          </ul>
          <details>
            <summary>What do I receive?</summary>
            <p>
              {free
                ? "One email with the full 48-page PDF. No subscription."
                : "The complete 48-page PDF. The payment preview does not accept real money."}
            </p>
          </details>
          <details>
            <summary>Do I need a listing?</summary>
            <p>
              No. You can use the guide on its own or start a private draft.
            </p>
          </details>
          <details>
            <summary>Are these market prices?</summary>
            <p>
              The market chart shows reported closed sales. The valuation model
              and the offer comparison are illustrative only. Check your own
              terms with a qualified advisor.
            </p>
          </details>
          <a href="#offer">Back to the guide ↑</a> ·{" "}
          <a href="https://dealovr.vercel.app/sell">
            Estimate my business value
          </a>
          <div>
            <a href="/impressum">Legal notice</a> ·{" "}
            <a href="/datenschutz">Privacy</a>
          </div>
        </section>
      </div>
    </div>
  );
}
