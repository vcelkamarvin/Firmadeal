import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { publishedSellerGuides, SellerGuides } from "@/components/firmadeal/SellerGuides";
import { blogHref,blogPageSize,blogQuery,blogTopic,blogTopics,dateLabel,listBlogPosts,type BlogTopic } from "@/lib/firmadeal-blog";
import { canIndexSite, siteShareImage } from "@/lib/firmadeal-seo";

type Props={searchParams:Promise<{thema?:string;seite?:string}>};
const title="Wissen zu Firmenkauf und Unternehmensnachfolge";
const description="Was ist der Betrieb wert? Welche Unterlagen brauchen Käufer? Mit Checklisten und Rechnern den Verkauf oder die Übernahme vorbereiten.";
const topicTitles = {
  kaufen: "Unternehmen kaufen",
  verkaufen: "Unternehmen verkaufen",
  bewerten: "Unternehmenswert ermitteln",
  finanzierung: "Unternehmenskauf finanzieren",
};

export const dynamic="force-dynamic";
export async function generateMetadata({searchParams}:Props):Promise<Metadata> {
  const {thema,seite}=await searchParams;
  const {topic,page}=blogQuery(thema,seite);
  const canonical=blogHref(topic,page);
  const heading=topic ? topicTitles[topic] : title;
  const pageTitle=page>1?`${heading} – Seite ${page}`:heading;
  return {
    title:pageTitle,description,
    alternates:{canonical},robots:{index:!topic&&canIndexSite(),follow:canIndexSite()},
    openGraph:{title:pageTitle,description,url:canonical,images:[siteShareImage]},
  };
}

export default async function BlogPage({searchParams}:Props) {
  const {thema,seite}=await searchParams;
  const {topic,page}=blogQuery(thema,seite);
  const [{data,count,error}, guides]=await Promise.all([
    listBlogPosts(topic,page),
    !topic && page===1 ? publishedSellerGuides() : [],
  ]);
  const pageCount=Math.ceil((count??0)/blogPageSize);
  if (!error&&page>1&&page>pageCount) notFound();
  const next=topic?blogTopics[topic]:undefined;

  return <div className="fd-page fd-journal">
    <header className="fd-blog-head">
      <div className="fd-wrap fd-page-head">
        <h1>{topic ? topicTitles[topic] : <>Firmenkauf &amp; <em>Nachfolge</em></>}</h1>
        <Link className="fd-text-link" href={next?.href??"/nachfolge-ratgeber"}>{next?.action??"Zur Checkliste für die Übergabe"} <ArrowRight size={16} aria-hidden="true"/></Link>
      </div>
    </header>
    <div className="fd-wrap">
      <nav className="fd-tabs fd-blog-topics" aria-label="Ratgeber nach Thema">
        <Link aria-current={!topic?"page":undefined} href={blogHref(undefined)}>Alle</Link>
        {(Object.keys(blogTopics) as BlogTopic[]).map(key=><Link aria-current={key===topic?"page":undefined} key={key} href={blogHref(key)}>{blogTopics[key].label}</Link>)}
      </nav>
      {error ? <p className="fd-status" role="status">Die Ratgeber können gerade nicht geladen werden.</p> : data?.length
        ? <div className="fd-blog-grid">{data.map(post=>{
          const key=blogTopic(post.category,post.slug);
          const date=dateLabel(post.published_at);
          return <article className="fd-blog-card" key={post.id}>
            <Link href={`/blog/${encodeURIComponent(post.slug)}`}>
              <p className="fd-meta">
                <span>{key?blogTopics[key].label:"Nachfolge"}</span>
                {date && <time dateTime={post.published_at}>{date}</time>}
                {post.reading_time_minutes > 0 && <span>{post.reading_time_minutes} Min. Lesezeit</span>}
              </p>
              <h2>{post.title}</h2>
              <ArrowRight size={20} aria-hidden="true"/>
            </Link>
          </article>;
        })}</div>
        : <p className="fd-status">Zu diesem Thema sind noch keine Artikel veröffentlicht.</p>}
      {pageCount>1&&<nav className="fd-pagination" aria-label="Ratgeberseiten">
        {page>1&&<Link href={blogHref(topic,page-1)}>Zurück</Link>}
        <span>Seite {page} von {pageCount}</span>
        {page<pageCount&&<Link href={blogHref(topic,page+1)}>Weiter</Link>}
      </nav>}
      {!error && <SellerGuides className="fd-home-section"
        guides={guides.filter(guide => !data?.some(post => post.slug===guide.slug))}/>}
    </div>
  </div>;
}
