import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { blogTools } from "@/data/firmadeal/blog-tools";
import { publicDatabase } from "@/lib/firmadeal-db";

type Guide = (typeof blogTools)[number];

export async function publishedSellerGuides(): Promise<Guide[]> {
  const db = publicDatabase();
  if (!db) return [];
  const { data, error } = await db.from("blog_posts").select("slug")
    .eq("published", true).in("slug", blogTools.map(tool => tool.slug))
    .abortSignal(AbortSignal.timeout(1500));
  if (error || !data?.length) return [];
  const published = new Set(data.map(row => row.slug));
  return blogTools.filter(tool => published.has(tool.slug));
}

export function SellerGuides({ guides, className }: { guides: Guide[]; className: string }) {
  if (!guides.length) return null;
  return <section className={className} aria-labelledby="seller-guides-title">
    <div className="fd-section-head">
      <h2 id="seller-guides-title">Verkauf nach Branche vorbereiten</h2>
    </div>
    <ul className="fd-three">
      {guides.map(guide => <li className="fd-tool" key={guide.slug}>
        <h3>
          <Link className="fd-text-link" href={`/blog/${encodeURIComponent(guide.slug)}`}>
            {guide.title} <ArrowRight size={17} aria-hidden="true"/>
          </Link>
        </h3>
        <p>{guide.description}</p>
      </li>)}
    </ul>
  </section>;
}
