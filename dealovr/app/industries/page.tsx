import App from "../ui";
import { MarketTable } from "./tools";
import { origin, pageMeta, publicPages } from "../../core/seo";
import { sectors, industryPath } from "../../core/industries";
import { provenance } from "../../core/market";
import { IndustryArt } from "../steps";
import "./industry.css";

export const metadata = pageMeta(
  "/industries",
  ...publicPages.get("/industries")!,
);
export default function Industries() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: metadata.title,
    url: origin + "/industries",
    mainEntity: {
      "@type": "ItemList",
      itemListElement: [...sectors, "Pool maintenance"]
        .sort((a, b) => a.localeCompare(b, "en-US"))
        .map((s, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: s,
          url: origin + industryPath(s),
        })),
    },
  };
  return (
    <App path={["industries"]} query={{}}>
      <main className="ig">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
        <div className="igBanner">
          <div className="wrap igOverview">
            <div>
              <div className="igCrumbs">
                <a href="/">Dealovr</a> / Industry guides
              </div>
              <h1>
                Business valuation multiples <em>by industry</em>
              </h1>
              <p>
                Compare {sectors.length} US industries. Pick one to calculate a
                value, see a worked example and check the records a buyer may
                request.
              </p>
            </div>
            <div className="igTown">
              <IndustryArt industry="Coffee shops" />
              <IndustryArt industry="HVAC" />
              <IndustryArt industry="Landscaping" />
            </div>
          </div>
        </div>
        <section className="wrap igDirectory">
          <h2>US business sales in {provenance.year}</h2>
          <p>
            Each multiple is an average of sale price divided by annual cash
            flow. Days on market are medians. Small samples can shift with just
            a few sales.
          </p>
          <MarketTable />
          <a className="link" href={provenance.source}>
            Source · BizBuySell, full-year {provenance.year} sector data ↗
          </a>
          <div className="igNext">
            <div>
              <h2>Don’t see your industry?</h2>
              <p>Use your own multiple or set an asking price.</p>
            </div>
            <a className="primary" href="/valuation">
              Free valuation →
            </a>
          </div>
        </section>
      </main>
    </App>
  );
}
