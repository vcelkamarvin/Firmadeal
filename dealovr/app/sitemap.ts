import { origin, production, publicPaths } from "../core/seo";
export default function sitemap() {
  return production()
    ? publicPaths.map((path) => ({ url: origin + path }))
    : [];
}
