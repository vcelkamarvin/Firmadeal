import type { MetadataRoute } from "next";
import { guideEditedOn, guides } from "@/data/firmadeal/guides";
import { blogLastModified } from "@/lib/firmadeal-blog";
import { publicDatabase } from "@/lib/firmadeal-db";
import { canIndexSite, siteOrigin, validSeoDate } from "@/lib/firmadeal-seo";

const pages = ["","/listings","/kaeufer","/kaufgesuche","/unternehmen-verkaufen","/unternehmenswert",
  "/unternehmenswert/szenario","/nachfolge-atlas","/nachfolge-ratgeber","/berater","/pricing","/blog","/impressum","/datenschutz","/agb"];

export const dynamic = "force-dynamic";

export default async function sitemap():Promise<MetadataRoute.Sitemap> {
  if (!canIndexSite()) return [];
  const entries:MetadataRoute.Sitemap = pages.map(path => ({url:siteOrigin+path}));
  entries.push(...Object.keys(guides).map(key=>({url:`${siteOrigin}/nachfolge-ratgeber/${key}`,lastModified:guideEditedOn})));
  const db = publicDatabase();
  if (!db) return entries;
  const tables = [
    {key:"listings",prefix:"/listings/"},
    {key:"blog",prefix:"/blog/"},
  ];
  const [listings,articles] = await Promise.all(tables.map(async ({key,prefix}) => {
    const result:MetadataRoute.Sitemap = [];
    for (let start=0;;start+=500) {
      const {data,error} = key === "blog"
        ? await db.from("blog_posts").select("slug,updated_at,published_at").eq("published",true).order("slug").range(start,start+499)
        : await db.from("firmadeal_public_listings").select("id,updated_at").order("id").range(start,start+499);
      if (error || !data?.length) break;
      for (const row of data) {
        const slug = "slug" in row ? row.slug : row.id;
        if (typeof slug !== "string" || !slug) continue;
        const lastModified = "slug" in row
          ? blogLastModified(slug,row.updated_at,row.published_at)
          : validSeoDate(row.updated_at);
        result.push({url:siteOrigin+prefix+encodeURIComponent(slug),lastModified});
      }
      if (data.length < 500) break;
    }
    return result;
  }));
  return entries.concat(listings,articles);
}
