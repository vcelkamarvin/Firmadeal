import { notFound } from "next/navigation";
import { CheckCircle2, ArrowRight } from "lucide-react";
import { origin, pageMeta } from "../../../core/seo";
import {
  sectors,
  industryPath,
  bySlug,
  guideFor,
} from "../../../core/industries";
import { guides } from "../../../core/industry-guides";
import { provenance, rates } from "../../../core/market";
import { inventory, detailUrl, usd } from "../../../core/data";
import App from "../../ui";
import { IndustryArt } from "../../steps";
import { PublicListings } from "../../marketplace";
import { IndustryCalculator } from "../tools";
import "../industry.css";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return sectors.map((s) => ({ slug: industryPath(s).split("/")[2] }));
}
function content(slug: string) {
  const industry = bySlug(slug);
  if (!industry) notFound();
  const guide = guides[industry],
    rate = rates[industry];
  const title = guide.topic + " valuation & multiples";
  return {
    industry,
    guide,
    rate,
    meta: pageMeta(
      industryPath(industry),
      title,
      guide.focus + " Calculate a value using 2025 US sales.",
    ),
  };
}
export async function generateMetadata({ params }: Props) {
  return content((await params).slug).meta;
}
export default async function Industry({ params }: Props) {
  const { industry, guide, rate, meta } = content((await params).slug);
  const sample = inventory.find((b) => guideFor(b.sub) === industry);
  const multiple = rate.multiple.toFixed(2);
  const schema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: meta.title,
    description: meta.description,
    url: meta.alternates.canonical,
    inLanguage: "en-US",
    citation: provenance.source,
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        ["Dealovr", "/"],
        ["Industry guides", "/industries"],
        [industry, industryPath(industry)],
      ].map(([name, path], index) => ({
        "@type": "ListItem",
        position: index + 1,
        name,
        item: origin + path,
      })),
    },
  };
  return (
    <App path={["industries", (await params).slug]} query={{}}>
      <main className="ig">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
        <div className="igBanner" id="estimate">
          <div className="wrap igHero">
            <div>
              <div className="igCrumbs">
                <a href="/">Dealovr</a> /{" "}
                <a href="/industries">Industry guides</a> / {industry}
              </div>
              <h1>
                {guide.topic} <em>valuation</em>
              </h1>
              <p>{guide.focus}</p>
              <dl>
                {[
                  [multiple + "×", "Avg. cash flow multiple"],
                  [rate.days + " days", "Median time on market"],
                  [rate.sales.toLocaleString("en-US"), "Reported sales"],
                ].map(([value, label]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
              <a className="igSource" href={rate.source}>
                BizBuySell · US sales, {provenance.year}{" "}
                {guide.sampleScope && "· " + guide.sampleScope} ↗
              </a>
            </div>
            <IndustryCalculator industry={industry} example={guide.earnings} />
          </div>
        </div>
        <div className="wrap igBody">
          <section className="igAnalysis">
            <div>
              <h2>How to read the {multiple}× multiple</h2>
              <p>
                At {usd(guide.earnings)} in annual owner earnings, the industry
                average gives an illustrative value of{" "}
                <b>{usd(Math.round(guide.earnings * rate.multiple))}</b>. A{" "}
                {usd(10000)} change in earnings moves this estimate by{" "}
                {usd(Math.round(10000 * rate.multiple))}.
              </p>
              <p>
                Use seller’s discretionary earnings (SDE) for one working owner.
                Check any adjustments against the accounts.{" "}
                <a className="link" href="/valuation">
                  Calculate SDE from your records →
                </a>
              </p>
              <small>
                We use SDE as a proxy for reported cash flow. The{" "}
                {provenance.year} average is a starting point, not an appraisal.{" "}
                {rate.sales < 50
                  ? "This sample has fewer than 50 sales, so individual deals can have a large effect."
                  : "Time on market describes past sales. Your timeline may differ."}
              </small>
            </div>
            <aside className="igExample">
              <div>Worked example</div>
              <h2>{guide.question}</h2>
              <p>{guide.answer}</p>
            </aside>
          </section>
          <section className="igChecklist">
            <div>
              <h2>What buyers should check</h2>
              <p>Selling? Prepare these records before you take calls.</p>
            </div>
            <ul>
              {guide.checks.map((text) => (
                <li key={text}>
                  <CheckCircle2 size={21} />
                  {text}
                </li>
              ))}
            </ul>
          </section>
          <PublicListings q={{ cat: industry }} guide />
          <div className="igNext">
            <div>
              <h2>
                {sample
                  ? "Explore a sample listing"
                  : "Explore the marketplace"}
              </h2>
              <p>
                {sample
                  ? sample.title +
                    " · " +
                    sample.place +
                    " · " +
                    usd(sample.price)
                  : "Browse businesses across the United States."}
              </p>
            </div>
            <a
              className="primary"
              href={sample ? detailUrl(sample) : "/businesses"}
            >
              {sample ? "View sample" : "Browse businesses"}{" "}
              <ArrowRight size={16} />
            </a>
          </div>
          <div className="igMore">
            <h2>Related guides</h2>
            <a href="/industries" className="link">
              All industries →
            </a>
          </div>
          <div className="igRelated">
            {guide.related.map((x) => (
              <a key={x} href={industryPath(x)}>
                <IndustryArt industry={x} />
                <div>
                  <b>{x}</b>
                  <small>
                    {rates[x].multiple.toFixed(2)}× average multiple
                  </small>
                </div>
                <ArrowRight size={19} />
              </a>
            ))}
          </div>
        </div>
      </main>
    </App>
  );
}
