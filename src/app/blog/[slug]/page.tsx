import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Marked,Renderer } from "marked";
import { blogArticleUrl,blogHref,blogLastModified,blogTopic,blogTopics,dateLabel,getBlogPost,relatedBlogPosts } from "@/lib/firmadeal-blog";
import { blogRevisions } from "@/data/firmadeal/blog-revisions";
import { filters,listBusinesses,searchHref } from "@/lib/firmadeal-catalog";
import { DraftLink } from "@/components/firmadeal/DraftLink";
import { SaveSearch } from "@/components/firmadeal/MarketActions";
import { breadcrumbSchema, canIndexSite, seoJsonLd, siteOrigin, siteShareImage, validSeoDate } from "@/lib/firmadeal-seo";
import { blogToolFor } from "@/data/firmadeal/blog-tools";
import RestaurantCheck from "@/components/firmadeal/RestaurantCheck";
import FitnessCheck from "@/components/firmadeal/FitnessCheck";
import PhysioCheck from "@/components/firmadeal/PhysioCheck";
import WorksheetLink from "@/components/firmadeal/WorksheetLink";

const worksheets = {
  "pacht-check": RestaurantCheck,
  "mitglieder-check": FitnessCheck,
  "praxis-check": PhysioCheck,
};

const revision=(slug:string)=>Object.hasOwn(blogRevisions,slug)?blogRevisions[slug]:undefined;
type Props={params:Promise<{slug:string}>};
export const dynamic="force-dynamic";

function articleImage(value: string | null) {
  if (!value) return undefined;
  try {
    const url = new URL(value, siteOrigin);
    if (url.protocol === "https:") return url.href;
  } catch {}
  return undefined;
}

export async function generateMetadata({params}:Props):Promise<Metadata> {
  const {slug}=await params;
  const {data:post}=await getBlogPost(slug);
  if (!post) return {title:"Artikel nicht verfügbar",robots:{index:false}};
  const url=blogArticleUrl(post.slug);
  const tool=blogToolFor(slug);
  const title=tool?.title??post.title;
  const description=tool?.description??revision(slug)?.answer??post.excerpt??undefined;
  const image=articleImage(post.cover_image)??siteShareImage;
  return {
    title,description,alternates:{canonical:url},
    robots:{index:canIndexSite(),follow:canIndexSite()},
    authors:post.author?[{name:post.author}]:undefined,
    openGraph:{title,description,url,type:"article",siteName:"Firmadeal",locale:"de_DE",
      publishedTime:validSeoDate(post.published_at),modifiedTime:blogLastModified(slug,post.updated_at,post.published_at),
      images:[{url:image,alt:title}]},
    twitter:{card:"summary_large_image",title,description,images:[image]},
  };
}

const normalizeTitle=(value:string)=>value.toLowerCase().replace(/[^a-z0-9äöüß]/g,"");
function markdown(content:string,title:string) {
  const lines=content.trimStart().split("\n");
  const heading=lines[0]?.match(/^#{1,3}\s+(.+)$/)?.[1];
  if (heading&&normalizeTitle(heading)===normalizeTitle(title)) lines.shift();
  return md.parse(lines.join("\n"),{async:false}).replace(/<h1(\s|>)/g,"<h2$1").replace(/<\/h1>/g,"</h2>");
}

function webAddress(href:string) {
  try {
    const url=new URL(href,siteOrigin);
    return url.protocol==="https:"||url.protocol==="http:";
  } catch {return false;}
}

const renderer=new Renderer();
renderer.html=()=>""; // Article content uses Markdown and does not render embedded code.
renderer.link=function(token) {
  return webAddress(token.href)?Renderer.prototype.link.call(this,token):this.parser.parseInline(token.tokens);
};
renderer.image=function(token) {
  return webAddress(token.href)?Renderer.prototype.image.call(this,token):"";
};
const md=new Marked({renderer});

export default async function BlogArticlePage({params}:Props) {
  const {slug}=await params;
  const {data:post,error}=await getBlogPost(slug);
  if (error) throw new Error("Published article could not be loaded");
  if (!post) notFound();
  const edit=revision(slug);
  const tool=blogToolFor(slug);
  const Worksheet=tool && worksheets[tool.id];
  const title=tool?.title??post.title;
  const sellerCategory=tool?.sellerCategory??edit?.sellerCategory;
  const topic=blogTopic(post.category,slug);
  const next=topic?blogTopics[topic]:undefined;
  const buy=filters({aktuell:"1"});
  const [related,current]=await Promise.all([relatedBlogPosts(post.category,slug),topic==="kaufen"?listBusinesses(buy,1):null]);
  const published=dateLabel(post.published_at);
  const lastChange=blogLastModified(slug,post.updated_at,post.published_at);
  const url=blogArticleUrl(post.slug);
  const author=post.author?.trim();
  const cover=articleImage(post.cover_image);
  const publisher={"@type":"Organization",name:"Firmadeal",url:siteOrigin};
  const structured={
    "@context":"https://schema.org","@graph":[
      {"@type":"BlogPosting",headline:title,description:tool?.description??edit?.answer??post.excerpt??undefined,
        image:cover,inLanguage:"de-DE",articleSection:next?.label??"Nachfolge",
        datePublished:validSeoDate(post.published_at),dateModified:lastChange,
        author:author?(/^Firmadeal(?:\s|$)/i.test(author)?{...publisher,name:author}:{"@type":"Person",name:author}):undefined,
        publisher,
        mainEntityOfPage:{"@type":"WebPage","@id":url}},
      breadcrumbSchema([["Wissen & Ratgeber","/blog"],[title,url]]),
    ],
  };

  return <div className="fd-page fd-blog-article">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:seoJsonLd(structured)}}/>
    <header className="fd-wrap fd-page-head">
      <nav aria-label="Brotkrumennavigation"><Link href="/blog" className="fd-crumb">← Wissen &amp; Ratgeber</Link></nav>
      <h1>{title}</h1>
      <p className="fd-meta">{post.author&&<span>{post.author}</span>}{published&&<time dateTime={post.published_at}>{published}</time>}
        {post.reading_time_minutes>0&&<span>{post.reading_time_minutes} Min. Lesezeit</span>}</p>
      {lastChange && lastChange.slice(0,10)!==validSeoDate(post.published_at)?.slice(0,10)&&
        <p className="fd-meta">Aktualisiert am <time dateTime={lastChange}>{dateLabel(lastChange)}</time></p>}
      {tool && <div className="fd-actions fd-worksheet-nav"><a className="fd-text-link" href={`#${tool.id}`}>{tool.label} ↓</a>
        <a className="fd-text-link" href="#ratgeber">Direkt zum Ratgeber ↓</a></div>}
    </header>
    {tool && Worksheet && <div className="fd-wrap fd-worksheet" data-clarity-mask="true">
      <Worksheet/>
      <WorksheetLink url={url+"#"+tool.id}/>
      <div className="fd-print-source">Firmadeal.de · {tool.label}<br/>{url}#{tool.id}</div>
    </div>}
    <div className="fd-wrap fd-detail fd-blog-article-layout">
      <article className="fd-card fd-prose" id="ratgeber">
        {tool && <h2 className="fd-guide-title">{post.title}</h2>}
        {(edit?.answer||post.excerpt)&&<p className="fd-blog-lead">{edit?.answer??post.excerpt}</p>}
        {tool?.id==="pacht-check" && <section className="fd-lease-note">
          <h3>Welche Zahl gehört in den Rechner?</h3>
          <p>Der Pacht-Check zeigt die Änderung des Jahresergebnisses. Im Beispiel unten wird mit bereinigtem Gewinn gerechnet. Der <Link href="/unternehmenswert">Unternehmenswertrechner</Link> benötigt dagegen das nachhaltige EBITDA, also das Ergebnis vor Zinsen, Steuern und Abschreibungen. Übernehmen Sie den Gewinn oder den Faktor aus dem Beispiel deshalb nicht ungeprüft. Die Faktoren sind Modellannahmen. Sie stammen nicht aus einer Auswertung bestätigter Verkaufspreise.</p>
          <a href="https://www.ihk.de/osnabrueck/existenzgruendung-unternehmensfoerderung/nachfolge/kae-unternehmensbewertung-1073420">IHK Osnabrück · Kennzahlen beim Multiplikatorverfahren</a>
        </section>}
        {edit&&<section aria-labelledby="praxisbeispiel">
          <h2 id="praxisbeispiel">Praxisbeispiel</h2><p>{edit.example}</p>
          <h2>Checkliste</h2><ul>{edit.checklist.map(item=><li key={item}>{item}</li>)}</ul>
        </section>}
        <div className="fd-article" dangerouslySetInnerHTML={{__html:markdown(post.content??"",post.title)}}/>
        {edit&&<section aria-labelledby="quellen"><h2 id="quellen">Quellen</h2>
          <ul>{edit.sources.map(([label,href])=><li key={href}><a href={href}>{label}</a></li>)}</ul>
        </section>}
      </article>
      <aside className="fd-card fd-form" aria-label="Weitere Schritte">
        <h2 className="fd-small-title">Nächster Schritt</h2>
        {sellerCategory ? <DraftLink category={sellerCategory}>{tool ? "Kostenlosen Inseratsentwurf starten" : `Entwurf für ${sellerCategory} starten`}</DraftLink>
          : current?.count===0&&!current.error ? <SaveSearch href={searchHref("/listings",buy)} label="Suche nach aktiven Angeboten speichern"/>
          : <Link className="fd-button" href={next?.href??"/nachfolge-ratgeber"}>{next?.action??"Zur Checkliste für die Übergabe"}</Link>}
        {related.length>0&&<><h2 className="fd-small-title">Weitere Artikel</h2>
          {related.map(item=><Link key={item.slug} className="fd-text-link" href={`/blog/${encodeURIComponent(item.slug)}`}>{item.title}</Link>)}</>}
        {next&&<Link className="fd-text-link" href={blogHref(topic)}>Alle Artikel: {next.label}</Link>}
        <Link className="fd-text-link" href="/nachfolge-ratgeber">Checkliste für die Betriebsübergabe</Link>
      </aside>
    </div>
  </div>;
}
