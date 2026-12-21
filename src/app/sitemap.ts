import type { MetadataRoute } from "next";
import { blogRevisionDate,blogRevisions } from "@/data/firmadeal/blog-revisions";
import { guides } from "@/data/firmadeal/guides";
import { publicDatabase } from "@/lib/firmadeal-db";

const origin = "https://www.firmadeal.de";
const pages = ["","/listings","/kaeufer","/kaufgesuche","/unternehmen-verkaufen","/unternehmenswert",
  "/unternehmenswert/szenario","/nachfolge-atlas","/nachfolge-ratgeber","/berater","/pricing","/blog","/impressum","/datenschutz","/agb"];

export const dynamic = "force-dynamic";

export default async function sitemap():Promise<MetadataRoute.Sitemap> {
  if (process.env.VERCEL_ENV === "preview") return [];
  const entries:MetadataRoute.Sitemap = pages.map(path => ({url:origin+path}));
  entries.push(...Object.keys(guides).map(key=>({url:`${origin}/nachfolge-ratgeber/${key}`,lastModified:"2026-12-20"})));
  const db = publicDatabase();
  if (!db) return entries;
  const tables = [
    {prefix:"/listings/",published:false},
    {prefix:"/blog/",published:true},
  ];
  const feeds = await Promise.all(tables.map(async ({prefix,published}) => {
    const result:MetadataRoute.Sitemap = [];
    for (let start=0;;start+=500) {
      const {data,error} = published
        ? await db.from("blog_posts").select("slug,updated_at").eq("published",true).order("slug").range(start,start+499)
        : await db.from("firmadeal_public_listings").select("id,updated_at").order("id").range(start,start+499);
      if (error || !data?.length) break;
      for (const row of data) {
        const slug = "slug" in row ? row.slug : row.id;
        const currentDate=row.updated_at?new Date(row.updated_at):undefined;
        const revised=published&&Object.hasOwn(blogRevisions,slug)?new Date(blogRevisionDate):undefined;
        const lastModified=revised&&(!currentDate||revised>currentDate)?revised:currentDate;
        result.push({url:origin+prefix+encodeURIComponent(slug),lastModified});
      }
      if (data.length < 500) break;
    }
    return result;
  }));
  return entries.concat(...feeds);
}
