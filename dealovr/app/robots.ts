import { origin, production } from "../core/seo";
export default function robots() {
  return production()
    ? {
        rules: [
          { userAgent: ["Googlebot", "Google-InspectionTool"], allow: "/" },
          { userAgent: "*", allow: "/" },
        ],
        sitemap: origin + "/sitemap.xml",
      }
    : { rules: { userAgent: "*", disallow: "/" } };
}
