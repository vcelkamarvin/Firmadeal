import { blogToolFor, blogToolsUpdated } from "@/data/firmadeal/blog-tools";
import { cache } from "react";
import { blogRevisionDate, blogRevisions } from "@/data/firmadeal/blog-revisions";
import { publicDatabase } from "@/lib/firmadeal-db";
import { siteOrigin, validSeoDate } from "@/lib/firmadeal-seo";

const fields="id,slug,title,excerpt,category,author,reading_time_minutes,published_at";
export const blogPageSize=12;
export const blogTopics={
  kaufen:{label:"Kaufen",categories:["kauf"],href:"/listings?aktuell=1",action:"Aktuelle Angebote ansehen"},
  verkaufen:{label:"Verkaufen",categories:["verkauf","nachfolge"],href:"/sell",action:"Kostenlosen Entwurf starten"},
  bewerten:{label:"Bewerten",categories:["bewertung"],href:"/unternehmenswert",action:"Unternehmenswert berechnen"},
  finanzierung:{label:"Finanzierung",categories:["finanzierung"],href:"/#finanzierung",action:"Finanzierung berechnen"},
} as const;
export type BlogTopic=keyof typeof blogTopics;

export function blogTopic(category:string,slug:string):BlogTopic | undefined {
  if (slug==="unternehmen-kaufen-finanzierung") return "finanzierung";
  if (slug==="due-diligence-vorbereitung") return "kaufen";
  return (Object.keys(blogTopics) as BlogTopic[]).find(key=>blogTopics[key].categories.some(value=>value===category));
}

export function blogQuery(thema:string|undefined,seite:string|undefined) {
  const page=Number(seite);
  return {
    topic:thema&&Object.hasOwn(blogTopics,thema)?thema as BlogTopic:undefined,
    page:seite&&/^\d+$/.test(seite)&&page>=1&&page<=10_000?page:1,
  };
}

export function blogHref(topic:BlogTopic|undefined,page=1) {
  const query=new URLSearchParams();
  if (topic) query.set("thema",topic);
  if (page>1) query.set("seite",String(page));
  return query.size?`/blog?${query}`:"/blog";
}

export function blogArticleUrl(slug: string) {
  return `${siteOrigin}/blog/${encodeURIComponent(slug)}`;
}

export function blogLastModified(slug: string, updated: string | null, published: string | null) {
  const updatedAt = validSeoDate(updated);
  const publishedAt = validSeoDate(published);
  const revisedAt = Object.hasOwn(blogRevisions,slug) ? validSeoDate(blogRevisionDate) : undefined;
  const worksheetDate = blogToolFor(slug) ? validSeoDate(blogToolsUpdated) : undefined;
  return [updatedAt, publishedAt, revisedAt, worksheetDate].filter((date): date is string => Boolean(date)).sort().at(-1);
}

export async function listBlogPosts(topic:BlogTopic|undefined,page:number) {
  const db=publicDatabase();
  if (!db) return {data:null,count:null,error:true};
  let request=db.from("blog_posts").select(fields,{count:"exact"}).eq("published",true);
  if (topic==="finanzierung") request=request.or("category.eq.finanzierung,slug.eq.unternehmen-kaufen-finanzierung");
  if (topic==="kaufen") request=request.or("category.eq.kauf,slug.eq.due-diligence-vorbereitung").neq("slug","unternehmen-kaufen-finanzierung");
  if (topic==="verkaufen" || topic==="bewerten") request=request.in("category",blogTopics[topic].categories)
    .neq("slug","unternehmen-kaufen-finanzierung").neq("slug","due-diligence-vorbereitung");
  const start=(page-1)*blogPageSize;
  return request.order("published_at",{ascending:false,nullsFirst:false}).order("slug").range(start,start+blogPageSize-1);
}

export const getBlogPost=cache(async (slug:string)=>{
  const db=publicDatabase();
  if (!db) return {data:null,error:true};
  return db.from("blog_posts").select(`${fields},content,cover_image,updated_at`).eq("published",true).eq("slug",slug).maybeSingle();
});

export async function relatedBlogPosts(category:string,slug:string) {
  const {data}=await publicDatabase()?.from("blog_posts").select("slug,title").eq("published",true)
    .eq("category",category).neq("slug",slug).order("published_at",{ascending:false}).limit(3)??{};
  return data??[];
}

export function dateLabel(raw:string|null) {
  if (!raw) return "";
  const date=new Date(raw);
  return Number.isNaN(date.getTime())?"":date.toLocaleDateString("de-DE",{timeZone:"Europe/Berlin"});
}
