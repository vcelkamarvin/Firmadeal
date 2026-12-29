import { CheckCircle2 } from "lucide-react";
import { origin, pageMeta } from "../../../core/seo";
import { industryPath } from "../../../core/industries";
import { detailUrl, inventory } from "../../../core/data";
import { PublicListings } from "../../marketplace";
import App from "../../ui";
import { RouteTool } from "./route-tool";
import "../industry.css";

const path = industryPath("Pool maintenance");
export const metadata = pageMeta(
  path,
  "Pool Route Calculator | Revenue, Costs & Drive Time",
  "Estimate pool service revenue, monthly contribution and drive time. Check customer retention and route density before buying or selling a pool business.",
);
const schema = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  name: metadata.title,
  url: origin + path,
  description: metadata.description,
  inLanguage: "en-US",
  breadcrumb: {
    "@type": "BreadcrumbList",
    itemListElement: [
      ["Dealovr", "/"],
      ["Industry guides", "/industries"],
      ["Pool maintenance", path],
    ].map(([name, url], i) => ({
      "@type": "ListItem",
      position: i + 1,
      name,
      item: origin + url,
    })),
  },
};
const sample = inventory.find((item) => item.sub === "Pool maintenance")!;
export default function PoolMaintenance() {
  return (
    <App path={["industries", "pool-maintenance"]} query={{}}>
      <main className="ig">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
        <div className="igBanner">
          <div className="wrap igHero poolHero">
            <div>
              <div className="igCrumbs">
                <a href="/">Dealovr</a> /{" "}
                <a href="/industries">Industry guides</a> / Pool maintenance
              </div>
              <h1>
                Pool route <em>calculator</em>
              </h1>
              <p>
                How much does a weekly pool service route bring in? Change the
                example to see what’s left after direct costs and how much time
                you spend driving.
              </p>
              <p>
                Include technician pay, chemicals and fuel in monthly costs. The
                model assumes one weekly visit per pool and twelve paid months.
                Exclude one-time repairs.
              </p>
              <a className="igSource" href="#route-check">
                See how to assess a route ↓
              </a>
            </div>
            <RouteTool />
          </div>
        </div>
        <div className="wrap igBody">
          <section id="route-check" className="igAnalysis">
            <div>
              <h2>How to value a pool service route</h2>
              <p>
                Start with recurring service fees actually collected. With 80
                pools at $160 a month, monthly revenue is $12,800. Direct costs
                of $95 per pool leave $5,200 before overhead, equipment
                replacement and any owner labor you have yet to include.
              </p>
              <p>
                Check how many customers will stay after a handover. Losing
                eight of those accounts would cut monthly revenue by $1,280. If
                all their direct costs disappear too, the monthly contribution
                falls by $520.
              </p>
              <small>
                These figures model route operations. They do not establish a
                sale price. Dealovr has no separate pool service multiple in its
                2025 dataset.
              </small>
            </div>
            <aside className="igExample">
              <div>Route density</div>
              <h2>What would you pay for shorter drives?</h2>
              <p>
                At 80 weekly visits, cutting average drive time from 12 to 9
                minutes saves four hours a week. Over 50 working weeks that
                frees up 200 hours. Compare actual routes on a map and check
                whether those hours can reduce payroll or fit more stops.
              </p>
            </aside>
          </section>
          <section className="igChecklist">
            <div>
              <h2>What to check before a handover</h2>
              <p>Bring anonymized route records to the first buyer call.</p>
            </div>
            <ul>
              {[
                "Match a year of deposits to recurring invoices. Separate seasonal openings, filter replacements and repair jobs.",
                "Compare stop counts with technician logs by neighborhood. Include paid travel and return visits in your costs.",
                "Review cancellations after price increases. Agree on introductions and how to handle prepaid visits if customers leave.",
              ].map((t) => (
                <li key={t}>
                  <CheckCircle2 size={21} />
                  {t}
                </li>
              ))}
            </ul>
          </section>
          <PublicListings q={{ cat: "Pool maintenance" }} guide />
          <div className="igNext">
            <div>
              <h2>
                {sample.title} · {sample.place}
              </h2>
              <p>
                Explore a sample listing or ask the Dealovr team about similar
                businesses.
              </p>
            </div>
            <a className="primary" href={detailUrl(sample)}>
              View sample →
            </a>
          </div>
          <div className="igMore">
            <h2>Related route businesses</h2>
            <a className="link" href="/industries">
              All industries →
            </a>
          </div>
          <div className="igRelated">
            <a href="/industries/landscaping">Landscaping route costs →</a>
            <a href="/industries/pest-control">Pest control callbacks →</a>
          </div>
        </div>
      </main>
    </App>
  );
}
