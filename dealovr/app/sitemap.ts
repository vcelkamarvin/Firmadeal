import { origin, production, publicPaths } from "../core/seo";
import { localPages } from "../core/local-markets";

export default function sitemap() {
  if (!production()) return [];
  return [...new Set(publicPaths)].map((path) => ({
    url: new URL(path, origin).href,
    // Use the editorial release date, never the build clock or data reference year.
    ...(localPages.has(path) ? { lastModified: "2026-12-29" } : {}),
  }));
}
