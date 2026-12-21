import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DraftLink } from "@/components/firmadeal/DraftLink";
import { guides } from "@/data/firmadeal/guides";

export function generateStaticParams() {return Object.keys(guides).map(thema=>({thema}));}
export const dynamicParams = false;
export async function generateMetadata({params}: {params:Promise<{thema:string}>}):Promise<Metadata> {
  const {thema} = await params;
  if (!Object.hasOwn(guides,thema)) return {robots:{index:false}};
  const guide = guides[thema];
  return {title:guide.title,description:guide.intro,alternates:{canonical:`/nachfolge-ratgeber/${thema}`}};
}

export default async function Page({params}: {params:Promise<{thema:string}>}) {
  const {thema} = await params;
  if (!Object.hasOwn(guides,thema)) notFound();
  const guide = guides[thema];
  const query = new URLSearchParams();
  if (guide.region) query.set("region",guide.region);
  if (guide.sector) query.set("sector",guide.sector);
  const links = `?${query}`;
  return <div className="fd-page fd-guide">
    <header className="fd-wrap fd-page-head">
      <Link className="fd-crumb" href="/nachfolge-ratgeber">← Ratgeber zur Betriebsübergabe</Link><h1>{guide.title}</h1>
      <p>{guide.intro}</p>
    </header>
    <div className="fd-wrap fd-detail"><article className="fd-card fd-prose">
      <h2>Darauf kommt es bei der Übergabe an</h2><p>{guide.focus}</p>
      <h2>Beispiel für die Vorbereitung</h2><p>{guide.example}</p>
      <h2>Checkliste für die Unterlagen</h2><ul>{guide.materials.map(item=><li key={item}>{item}</li>)}</ul>
      <h2>Quellen und Anlaufstellen</h2><p className="fd-article-links">
        {guide.sources.map(([label,href])=><a key={href} href={href}>{label}</a>)}</p>
      <p><small>Redaktioneller Stand: 20. Dezember 2026</small></p>
    </article><aside className="fd-card fd-form">
      {guide.sector?<DraftLink category={guide.sector}>Übergabe vorbereiten</DraftLink>:<Link href="/sell" className="fd-button">Übergabe vorbereiten</Link>}
      <Link href={`/kaufgesuche${links}`} className="fd-text-link">Passende Kaufgesuche ansehen →</Link>
      <Link href={`/listings${links}`} className="fd-text-link">Unternehmen ansehen →</Link>
      {guide.atlasCode&&<>
        <Link href={`/nachfolge-atlas?land=${guide.atlasCode}`} className="fd-text-link">Region im Atlas öffnen →</Link>
        <Link href={`/berater${links}`} className="fd-text-link">Beratung für die Übernahme →</Link>
      </>}
    </aside></div>
  </div>;
}
