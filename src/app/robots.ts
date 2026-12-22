import type { MetadataRoute } from "next";
import { canIndexSite, siteOrigin } from "@/lib/firmadeal-seo";

export default function robots():MetadataRoute.Robots {
  if (!canIndexSite()) return {rules:{userAgent:"*",disallow:"/"}};
  return {rules:{userAgent:"*",allow:"/",disallow:["/api/"]},sitemap:`${siteOrigin}/sitemap.xml`};
}
