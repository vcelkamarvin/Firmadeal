import Offer from "../../ebook/Offer";
import s from "./guide.module.css";
export default function Edition({ free }: { free: boolean }) {
  return (
    <div lang="en-US" className={s.root}>
      <header>
        <a href="https://dealovr.vercel.app/">Dealovr</a>
        <a href="https://dealovr.vercel.app/sell">Start a draft ↗</a>
      </header>
      <main>
        <section className={s.hero}>
          <div className={s.copy}>
            <small>U.S. SELLER’S FIELD GUIDE</small>
            <h1>Sell your business on your terms.</h1>
            <p>
              Which buyer puts more cash in your hands at closing? Compare
              offers, check financing and plan the handoff.
            </p>
            <div className={s.offer} id="offer">
              <strong>{free ? "Free" : "$19.99"}</strong> · 48 pages · PDF
              <Offer us free={free} />
            </div>
            <a href="#sample">Read the sample ↓</a>
          </div>
          <div aria-hidden className={s.book}>
            <b>Dealovr</b>
            <div>
              Selling Your
              <br />
              <i>Business</i>
            </div>
            <span>A field guide for small business owners</span>
            {[36, 51, 67, 82, 100].map((n, i) => (
              <em key={n} style={{ width: n + "%", opacity: (i + 1) / 5 }} />
            ))}
            <small>U.S. EDITION · 48 PAGES</small>
          </div>
        </section>
        <section id="sample" className={s.inside}>
          <small>PAGE 31 / FICTIONAL EXAMPLE</small>
          <h2>Which offer clears $400,000?</h2>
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
              No. These are fictional examples for practice. Check your own
              terms with a qualified advisor.
            </p>
          </details>
          <a href="#offer">Back to the guide ↑</a> ·{" "}
          <a href="https://dealovr.vercel.app/valuation">
            Estimate my business value
          </a>
          <div>
            <a href="/impressum">Legal notice</a> ·{" "}
            <a href="/datenschutz">Privacy</a>
          </div>
        </section>
      </main>
    </div>
  );
}
