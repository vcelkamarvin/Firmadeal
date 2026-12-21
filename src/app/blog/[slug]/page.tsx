import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Marked,Renderer } from "marked";
import { blogTopic,blogTopics,dateLabel,getBlogPost,relatedBlogPosts } from "@/lib/firmadeal-blog";
import { blogRevisionDate,blogRevisions } from "@/data/firmadeal/blog-revisions";
import { filters,listBusinesses,searchHref } from "@/lib/firmadeal-catalog";
import { DraftLink } from "@/components/firmadeal/DraftLink";
import { SaveSearch } from "@/components/firmadeal/MarketActions";

const origin="https://www.firmadeal.de";
const ogDefault=`${origin}/og-default.png`;
const articleUrl=(slug:string)=>`${origin}/blog/${encodeURIComponent(slug)}`;
const revision=(slug:string)=>Object.hasOwn(blogRevisions,slug)?blogRevisions[slug]:undefined;
const modified=(slug:string,updated:string|null,published:string|null)=>revision(slug)&&(!updated||Date.parse(updated)<Date.parse(blogRevisionDate))
  ?blogRevisionDate:updated??published??undefined;
type Props={params:Promise<{slug:string}>};
export const dynamic="force-dynamic";

export async function generateMetadata({params}:Props):Promise<Metadata> {
  const {slug}=await params;
  const {data:post}=await getBlogPost(slug);
  if (!post) return {title:"Artikel nicht verfügbar",robots:{index:false}};
  const url=articleUrl(slug);
  const description=revision(slug)?.answer??post.excerpt??undefined;
  const image=post.cover_image??ogDefault;
  return {
    title:post.title,description,alternates:{canonical:url},
    authors:post.author?[{name:post.author}]:undefined,
    openGraph:{title:post.title,description,url,type:"article",siteName:"Firmadeal",locale:"de_DE",
      publishedTime:post.published_at??undefined,modifiedTime:modified(slug,post.updated_at,post.published_at),
      images:[{url:image,alt:post.title}]},
    twitter:{card:"summary_large_image",title:post.title,description,images:[image]},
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
    const url=new URL(href,origin);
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
  const topic=blogTopic(post.category,slug);
  const next=topic?blogTopics[topic]:undefined;
  const buy=filters({aktuell:"1"});
  const [related,current]=await Promise.all([relatedBlogPosts(post.category,slug),topic==="kaufen"?listBusinesses(buy,1):null]);
  const published=dateLabel(post.published_at);
  const lastChange=modified(slug,post.updated_at,post.published_at);
  const url=articleUrl(slug);
  const structured={
    "@context":"https://schema.org","@graph":[
      {"@type":"Article",headline:post.title,description:edit?.answer??post.excerpt??undefined,
        image:post.cover_image??ogDefault,inLanguage:"de-DE",articleSection:next?.label??"Nachfolge",
        datePublished:post.published_at??undefined,dateModified:lastChange,
        author:post.author?{"@type":"Person",name:post.author}:undefined,
        publisher:{"@type":"Organization",name:"Firmadeal",url:origin},
        mainEntityOfPage:{"@type":"WebPage","@id":url}},
      {"@type":"BreadcrumbList",itemListElement:[
        {"@type":"ListItem",position:1,name:"Wissen zur Unternehmensnachfolge",item:`${origin}/blog`},
        {"@type":"ListItem",position:2,name:post.title,item:url}]},
    ],
  };

  return <div className="fd-page fd-blog-article">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(structured).replace(/</g,"\\u003c")}}/>
    <header className="fd-wrap fd-page-head">
      <nav aria-label="Brotkrumennavigation"><Link href="/blog" className="fd-crumb">← Wissen zur Unternehmensnachfolge</Link></nav>
      <h1>{post.title}</h1>
      <p className="fd-meta">{post.author&&<span>{post.author}</span>}{published&&<time dateTime={post.published_at}>{published}</time>}
        {post.reading_time_minutes>0&&<span>{post.reading_time_minutes} Min. Lesezeit</span>}</p>
    </header>
    <div className="fd-wrap fd-detail fd-blog-article-layout">
      <article className="fd-card fd-prose">
        {(edit?.answer||post.excerpt)&&<p className="fd-blog-lead">{edit?.answer??post.excerpt}</p>}
        {edit&&<section aria-labelledby="praxisbeispiel">
          <h2 id="praxisbeispiel">Praxisbeispiel</h2><p>{edit.example}</p>
          <h2>Checkliste</h2><ul>{edit.checklist.map(item=><li key={item}>{item}</li>)}</ul>
          <p className="fd-meta">Redaktionell überarbeitet am <time dateTime={blogRevisionDate}>{dateLabel(blogRevisionDate)}</time></p>
        </section>}
        <div className="fd-article" dangerouslySetInnerHTML={{__html:markdown(post.content??"",post.title)}}/>
        {edit&&<section aria-labelledby="quellen"><h2 id="quellen">Quellen</h2>
          <ul>{edit.sources.map(([label,href])=><li key={href}><a href={href}>{label}</a></li>)}</ul>
        </section>}
      </article>
      <aside className="fd-card fd-form" aria-label="Weitere Schritte">
        <h2 className="fd-small-title">Nächster Schritt</h2>
        {edit?.sellerCategory ? <DraftLink category={edit.sellerCategory}>Entwurf für {edit.sellerCategory} starten</DraftLink>
          : current?.count===0&&!current.error ? <SaveSearch href={searchHref("/listings",buy)} label="Suche nach aktiven Angeboten speichern"/>
          : <Link className="fd-button" href={next?.href??"/nachfolge-ratgeber"}>{next?.action??"Zur Checkliste für die Übergabe"}</Link>}
        {related.length>0&&<><h2 className="fd-small-title">Weitere Artikel</h2>
          {related.map(item=><Link key={item.slug} className="fd-text-link" href={`/blog/${encodeURIComponent(item.slug)}`}>{item.title}</Link>)}</>}
      </aside>
    </div>
  </div>;
}
