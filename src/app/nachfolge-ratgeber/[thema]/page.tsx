import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DraftLink } from "@/components/firmadeal/DraftLink";
import { guideEditedOn, guides } from "@/data/firmadeal/guides";
import { breadcrumbSchema, canIndexSite, seoJsonLd, siteOrigin, siteShareImage } from "@/lib/firmadeal-seo";

export function generateStaticParams() {return Object.keys(guides).map(thema=>({thema}));}
export const dynamicParams = false;
export async function generateMetadata({params}: {params:Promise<{thema:string}>}):Promise<Metadata> {
  const {thema} = await params;
  if (!Object.hasOwn(guides,thema)) return {robots:{index:false}};
  const guide = guides[thema];
  const canonical = `/nachfolge-ratgeber/${thema}`;
  return {
    title:guide.title,description:guide.intro,alternates:{canonical},robots:{index:canIndexSite(),follow:canIndexSite()},
    openGraph:{title:guide.title,description:guide.intro,url:canonical,type:"article",modifiedTime:guideEditedOn,images:[siteShareImage]},
  };
}

export default async function Page({params}: {params:Promise<{thema:string}>}) {
  const {thema} = await params;
  if (!Object.hasOwn(guides,thema)) notFound();
  const guide = guides[thema];
  const query = new URLSearchParams();
  if (guide.region) query.set("region",guide.region);
  if (guide.sector) query.set("sector",guide.sector);
  const links = query.size ? `?${query}` : "";
  const path = `/nachfolge-ratgeber/${thema}`;
  const structured = {
    "@context":"https://schema.org","@graph":[
      {"@type":"Article",headline:guide.title,description:guide.intro,inLanguage:"de-DE",dateModified:guideEditedOn,
        publisher:{"@type":"Organization",name:"Firmadeal",url:siteOrigin},
        mainEntityOfPage:{"@type":"WebPage","@id":siteOrigin+path}},
      breadcrumbSchema([["Wissen & Ratgeber","/blog"],["Ratgeber zur Betriebsübergabe","/nachfolge-ratgeber"],[guide.title,path]]),
    ],
  };
  return <div className="fd-page fd-guide">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:seoJsonLd(structured)}}/>
    <header className="fd-wrap fd-page-head">
      <Link className="fd-crumb" href="/nachfolge-ratgeber">← Ratgeber zur Betriebsübergabe</Link><h1>{guide.title}</h1>
      <p>{guide.intro}</p>
    </header>
    <div className="fd-wrap fd-detail"><article className="fd-card fd-prose">
      <h2>Darauf kommt es bei der Übergabe an</h2><p>{guide.focus}</p>
      <h2>Beispiel für die Vorbereitung</h2><p>{guide.example}</p>
      <h2>Checkliste für die Unterlagen</h2><ul>{guide.materials.map(item=><li key={item}>{item}</li>)}</ul>
      <h2>Quellen und Anlaufstellen</h2><p className="fd-article-links">
        {guide.sources.map(([label,href])=><a key={href} href={href}>{label}</a>)}</p>
      <p><small>Redaktioneller Stand: <time dateTime={guideEditedOn}>20. Dezember 2026</time></small></p>
    </article><aside className="fd-card fd-form">
      {guide.sector?<DraftLink category={guide.sector}>Übergabe vorbereiten</DraftLink>:<Link href="/sell" className="fd-button">Übergabe vorbereiten</Link>}
      <Link href={`/kaufgesuche${links}`} className="fd-text-link">Passende Kaufgesuche ansehen →</Link>
      <Link href={`/listings${links}`} className="fd-text-link">Unternehmen ansehen →</Link>
      <Link href="/blog?thema=verkaufen" className="fd-text-link">Artikel zum Unternehmensverkauf →</Link>
      {guide.atlasCode&&<>
        <Link href={`/nachfolge-atlas?land=${guide.atlasCode}`} className="fd-text-link">Region im Atlas öffnen →</Link>
        <Link href={`/berater${links}`} className="fd-text-link">Beratung für die Übernahme →</Link>
      </>}
    </aside></div>
  </div>;
}
