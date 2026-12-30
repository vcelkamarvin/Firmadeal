import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { publishedSellerGuides, SellerGuides } from "@/components/firmadeal/SellerGuides";
import { blogHref,blogPageSize,blogQuery,blogTopic,blogTopics,dateLabel,listBlogPosts,type BlogTopic } from "@/lib/firmadeal-blog";
import { canIndexSite, siteShareImage } from "@/lib/firmadeal-seo";

type Props={searchParams:Promise<{thema?:string;seite?:string}>};
const title="Wissen zu Firmenkauf und Unternehmensnachfolge";
const description="Ratgeber für Inhaber und Käufer. Erfahren Sie, wie Sie einen Betrieb bewerten, den Verkauf vorbereiten oder eine Übernahme finanzieren.";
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

  return <div className="fd-page">
    <header className="fd-wrap fd-page-head fd-blog-head">
      <h1>{topic ? topicTitles[topic] : title}</h1>
      <nav className="fd-tabs fd-blog-topics" aria-label="Ratgeber nach Thema">
        <Link aria-current={!topic?"page":undefined} href={blogHref(undefined)}>Alle</Link>
        {(Object.keys(blogTopics) as BlogTopic[]).map(key=><Link aria-current={key===topic?"page":undefined} key={key} href={blogHref(key)}>{blogTopics[key].label}</Link>)}
      </nav>
    </header>
    <div className="fd-wrap">
      <p className="fd-blog-next"><Link className="fd-text-link" href={next?.href??"/nachfolge-ratgeber"}>{next?.action??"Checkliste für die Betriebsübergabe"} <ArrowRight size={16} aria-hidden="true"/></Link></p>
      {error ? <p className="fd-status" role="status">Die Ratgeber können gerade nicht geladen werden.</p> : data?.length
        ? <div className="fd-blog-grid">{data.map(post=>{
          const key=blogTopic(post.category,post.slug);
          const date=dateLabel(post.published_at);
          return <article className="fd-card fd-tool fd-blog-card" key={post.id}>
            <Link href={`/blog/${encodeURIComponent(post.slug)}`}>
              <p className="fd-meta">{key?blogTopics[key].label:"Nachfolge"}{date&&<> · <time dateTime={post.published_at}>{date}</time></>}</p>
              <h2>{post.title}</h2>
              {post.excerpt&&<p className="fd-excerpt">{post.excerpt}</p>}
              <ArrowRight size={18} aria-hidden="true"/>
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
