import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowDown, ArrowRight, BriefcaseBusiness, Factory, Grid2X2, Hammer, HeartPulse, Laptop, Store, Truck, Utensils } from "lucide-react";
import { BusinessCard, SearchFields, SuccessorCard } from "@/components/firmadeal/Market";
import { BuyerExampleCard } from "@/components/firmadeal/BuyerExamples";
import { featuredBuyerExamples, buyerExamples } from "@/data/firmadeal/buyer-examples";
import MarketMap from "@/components/firmadeal/MarketMap";
import { SaveSearch } from "@/components/firmadeal/MarketActions";
import { BusinessPhoto } from "@/components/firmadeal/BusinessPhoto";
import FundingInstitutions from "@/components/firmadeal/FundingInstitutions";
import { SaleGuide } from "@/components/firmadeal/SaleGuide";
import { SellerPackage, SellerReach } from "@/components/firmadeal/SellerOffer";
import Rechner from "@/app/unternehmenswert/Rechner";
import { getAtlasRegions } from "@/lib/firmadeal-atlas";
import { blogTopic, blogTopics, listBlogPosts } from "@/lib/firmadeal-blog";
import { filters, first, listBusinesses, listSuccessors, pageSize, searchHref, type Query } from "@/lib/firmadeal-catalog";
import { listingPhotos } from "@/lib/firmadeal-photos";
import { optionalInt } from "@/lib/firmadeal-input";
import { canIndexSite } from "@/lib/firmadeal-seo";
import "./homepage.css";

const categories = [
  ["", "Alle Angebote", Grid2X2],
  ["Handwerk", "Handwerk", Hammer],
  ["Dienstleistungen", "Dienstleistungen", BriefcaseBusiness],
  ["Produktion", "Produktion", Factory],
  ["Gastronomie", "Gastronomie", Utensils],
  ["Einzelhandel", "Einzelhandel", Store],
  ["Gesundheit", "Gesundheit", HeartPulse],
  ["IT & Tech", "IT & Tech", Laptop],
  ["Transport & Logistik", "Logistik", Truck],
] as const;

export const dynamic = "force-dynamic";
export async function generateMetadata({ searchParams }: {searchParams: Promise<Query>}): Promise<Metadata> {
  const query = await searchParams;
  const f = filters(query);
  const title = "Unternehmen bewerten, verkaufen und kaufen";
  const description = "Schätzen Sie den Wert Ihres Unternehmens und bereiten Sie den Verkauf kostenlos vor. Entdecken Sie Betriebe zur Übernahme und Kaufgesuche von Nachfolgern.";
  const hasFilters = Boolean(f.q || f.sector || f.region || f.max || f.sort || f.page > 1 || query.kaufpreis || query.karte || query.land || query.vergleich);
  return {
    title,
    description,
    alternates: { canonical: "/" },
    robots: { index: !hasFilters && canIndexSite(), follow: true },
    openGraph: { title: `${title} | Firmadeal`, description, url: "/", locale: "de_DE", siteName: "Firmadeal", type: "website", images: ["/opengraph-image"] },
    twitter: { card: "summary_large_image", title: `${title} | Firmadeal`, description, images: ["/opengraph-image"] },
  };
}

export default async function HomePage({ searchParams }: {searchParams: Promise<Query>}) {
  const query = await searchParams;
  const criteria = filters(query);
  if (criteria.q || criteria.sector || criteria.region || criteria.max || criteria.sort || criteria.page > 1) {
    redirect(searchHref("/listings", criteria));
  }

  const f = filters({});
  const [companies, archives, successors, regions, blog] = await Promise.all([
    listBusinesses(f, pageSize), listBusinesses(f, pageSize, true), listSuccessors(f, 3), getAtlasRegions(),
    listBlogPosts(undefined, 1),
  ]);
  const archiveSearch = !companies.error && !companies.count && Boolean(archives.count);
  const searchPath = "/listings";
  const liveIds = new Set(companies.rows.map(item=>item.id));
  const historical = archives.rows.filter(item=>!liveIds.has(item.id)).slice(0, pageSize - companies.rows.length);
  const feature = [...companies.rows, ...historical].flatMap(item=>{
    const [src] = listingPhotos(item.images, item.archived);
    return src ? [{ item, src }] : [];
  })[0];
  const initialPrice = optionalInt(first(query.kaufpreis), 1_000_000_000) ?? undefined;
  const posts = blog.data?.slice(0, 3) ?? [];
  const guides = [
    { href: "/nachfolge-ratgeber", title: "Unternehmensverkauf vorbereiten", copy: "Welche Unterlagen und Entscheidungen Sie für erste Gespräche brauchen." },
    { href: "/nachfolge-ratgeber/maschinenbau", title: "Einen Produktionsbetrieb übernehmen", copy: "So prüfen Sie Auftragsbestand, Maschinen und Investitionsbedarf." },
    { href: "/nachfolge-ratgeber/kfz-werkstatt", title: "Eine Werkstatt bewerten", copy: "Wie Geräte, Miete und Stammkunden zum Unternehmenswert beitragen." },
  ];

  return <div className="fd-page fd-start fd-market-home fd-seller-home">
    <section className="fd-seller-home-intro" id="bewertung" aria-labelledby="start-titel">
      <div className="fd-wrap fd-start-hero">
        <header className="fd-seller-home-copy">
          <h1 id="start-titel">Finden Sie einen <span>Nachfolger</span> für Ihren Betrieb</h1>
          <p>Schätzen Sie Ihren Verkaufspreis, sehen Sie Kaufgesuche und erstellen Sie einen privaten Entwurf für Ihr Inserat.</p>
          <Link className="fd-text-link fd-home-buyer-link" href="/kaufgesuche">Nachfolger und Käufer ansehen <ArrowRight size={17} aria-hidden="true"/></Link>
        </header>
        <Rechner home/>
        {feature && <Link className="fd-home-real-offer" href={`/listings/${feature.item.id}`}>
          <BusinessPhoto src={feature.src} alt="" priority/>
          <span>
            <small>{feature.item.archived ? "Aus dem Inseratarchiv" : "Aktuelles Unternehmensangebot"}</small>
            <strong>{feature.item.title}</strong>
            <span>{feature.item.region || feature.item.country} · {feature.item.category} <ArrowRight size={14} aria-hidden="true"/></span>
          </span>
        </Link>}
      </div>
      <nav className="fd-wrap fd-home-quicklinks" aria-label="Wichtige Bereiche">
        <a href="#ablauf" className="fd-text-link">So läuft der Verkauf ab <ArrowDown size={16} aria-hidden="true"/></a>
        <Link href="/pricing" className="fd-text-link">Inseratspreis ansehen <ArrowRight size={16} aria-hidden="true"/></Link>
        <a href="#angebote" className="fd-text-link">Unternehmen entdecken <ArrowDown size={16} aria-hidden="true"/></a>
      </nav>
    </section>

    <section className="fd-wrap fd-start-section fd-home-marketplace" id="angebote" aria-labelledby="market-offers">
      <h2 id="market-offers">Unternehmen zur Übernahme finden</h2>
      <SearchFields f={f} mode="businesses" action={searchPath} compact/>
      <nav className="fd-home-categories" aria-label="Unternehmen nach Branche">
        {categories.map(([sector, label, Icon])=><Link key={label} href={searchHref(searchPath, {sector})} data-all={!sector || undefined}>
          <Icon size={23} strokeWidth={1.7} aria-hidden="true"/><span>{label}</span>
        </Link>)}
      </nav>
      {companies.rows.length > 0 ? <>
        <header className="fd-start-section-head">
          <h3>Aktuelle Angebote</h3>
          <Link className="fd-text-link" href="/listings?aktuell=1">Alle Angebote <ArrowRight size={17} aria-hidden="true"/></Link>
        </header>
        <div className="fd-home-listing-grid">{companies.rows.map(item=><BusinessCard key={item.id} item={item} tile/>)}</div>
      </> : !archiveSearch && <div className="fd-card fd-start-empty">
        <p>{companies.error ? "Aktuelle Angebote können gerade nicht geladen werden." : "Derzeit gibt es keine aktiven Angebote."}</p>
        <SaveSearch href="/listings?aktuell=1"/>
      </div>}
      {historical.length > 0 && <section className="fd-home-archive" aria-labelledby="home-archive">
        <header className="fd-start-section-head">
          <div><h3 id="home-archive">Frühere Inserate</h3>
            <p>{archiveSearch ? "Derzeit gibt es keine aktiven Angebote. Preise und Verfügbarkeit sind historisch." : "Originale Angebote. Preise und Verfügbarkeit sind historisch."}</p></div>
          <div className="fd-actions">
            {archiveSearch && <SaveSearch href="/listings?aktuell=1"/>}
            <Link className="fd-text-link" href="/listings#fruehere-inserate">Alle früheren Inserate <ArrowRight size={17} aria-hidden="true"/></Link>
          </div>
        </header>
        <div className="fd-home-listing-grid">{historical.map(item=><BusinessCard key={item.id} item={item} tile/>)}</div>
      </section>}
    </section>

    <section className="fd-wrap fd-start-section fd-home-seekers" id="aktuelle-kaufgesuche" aria-labelledby="market-seekers">
      <header className="fd-start-section-head"><div><h2 id="market-seekers">Wer sucht einen Betrieb?</h2>
        <p>Sehen Sie, in welcher Branche und Region Nachfolger und Investoren suchen.</p></div>
        <Link className="fd-text-link" href="/kaufgesuche">Aktuelle Kaufgesuche <ArrowRight size={17} aria-hidden="true"/></Link>
      </header>
      {successors.rows.length > 0 && <div className="fd-start-cards">{successors.rows.map(item=><SuccessorCard key={item.id} item={item}/>)}</div>}
      <div className="fd-buyer-examples" id="kaufgesuche">
        <header className="fd-start-section-head"><div><h3>Beispiel-Kaufgesuche</h3><p>Fiktive Profile, die zeigen, wie ein Kaufgesuch aufgebaut ist.</p></div>
          <Link className="fd-text-link" href="/kaufgesuche#beispiele">Alle {buyerExamples.length} Beispiele im Katalog <ArrowRight size={17} aria-hidden="true"/></Link></header>
        <div className="fd-start-cards">{featuredBuyerExamples.map(item=><BuyerExampleCard key={item.id} item={item}/>)}</div>
      </div>
    </section>

    <FundingInstitutions initialPrice={initialPrice}/>

    <div className="fd-home-selling-band">
      <SaleGuide/>
      <section className="fd-wrap fd-home-seller-package" id="inseratspreis" aria-labelledby="home-price">
        <div className="fd-home-seller-cta">
          <h2 id="home-price">Bereit, Ihren Betrieb anzubieten?</h2>
          <p>Prüfen Sie Ihren Entwurf kostenlos in der Vorschau. Dort wählen Sie, ob Firmadeal das Inserat nach Prüfung veröffentlicht oder Sie den Betrieb gezielt vorstellen.</p>
          <div className="fd-actions">
            <Link className="fd-button" href="/sell">Kostenlosen Entwurf starten <ArrowRight size={17} aria-hidden="true"/></Link>
            <Link className="fd-text-link" href="/pricing">Preis und Leistung <ArrowRight size={16} aria-hidden="true"/></Link>
          </div>
        </div>
        <SellerPackage/>
      </section>
      <div className="fd-wrap fd-home-reach"><SellerReach publishedOffers={companies.error ? null : companies.count} compact/></div>
    </div>

    <section className="fd-wrap fd-start-section" id="deutschlandkarte" aria-labelledby="regionen-titel">
      <header className="fd-start-section-head"><div>
        <h2 id="regionen-titel">Wie sieht die Nachfolge in Ihrer Region aus?</h2>
        <p>Vergleichen Sie Unternehmensangebote und Kaufgesuche nach Bundesland.</p></div>
        <Link className="fd-text-link" href="/nachfolge-atlas">Zum Nachfolge-Atlas <ArrowRight size={17} aria-hidden="true"/></Link>
      </header>
      <MarketMap rows={regions} listings={[...companies.rows, ...historical].map(({ id, title, region, archived })=>({ id, title, region, archived }))}
        initialState={{ metric: first(query.karte), selected: first(query.land), compared: first(query.vergleich) }}/>
    </section>

    <section className="fd-wrap fd-start-section fd-home-reading" id="ratgeber" aria-labelledby="home-guides">
      <header className="fd-start-section-head"><div><h2 id="home-guides">Wissen für Ihre Betriebsübergabe</h2>
        <p>Von der ersten Bewertung bis zur Übergabe.</p></div>
        <div className="fd-actions">
          <Link className="fd-text-link" href="/nachfolge-ratgeber">Ratgeber <ArrowRight size={17} aria-hidden="true"/></Link>
          <Link className="fd-text-link" href="/blog">Zum Blog <ArrowRight size={17} aria-hidden="true"/></Link>
        </div>
      </header>
      <div className="fd-start-cards">
        {posts.length > 0 ? posts.map(post=>{
          const topic = blogTopic(post.category, post.slug);
          return <Link key={post.slug} className="fd-card fd-home-reading-card" href={`/blog/${post.slug}`}>
            <span>{topic ? blogTopics[topic].label : "Blog"}</span><h3>{post.title}</h3>
            {post.excerpt && <p>{post.excerpt}</p>}<ArrowRight size={17} aria-hidden="true"/>
          </Link>;
        }) : guides.map(guide=><Link key={guide.href} className="fd-card fd-home-reading-card" href={guide.href}>
          <span>Ratgeber</span><h3>{guide.title}</h3><p>{guide.copy}</p><ArrowRight size={17} aria-hidden="true"/>
        </Link>)}
      </div>
    </section>
  </div>;
}
