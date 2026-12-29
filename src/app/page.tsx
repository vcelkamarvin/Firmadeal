import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Search, ArrowRight, BriefcaseBusiness, Factory, Hammer, HeartPulse, Laptop, Store, Truck, Utensils } from "lucide-react";
import { BusinessCard, SearchFields, SuccessorCard } from "@/components/firmadeal/Market";
import { BuyerExampleCard } from "@/components/firmadeal/BuyerExamples";
import { localSellerReview } from "@/lib/firmadeal-local-review";
import { featuredBuyerExamples, buyerExamples } from "@/data/firmadeal/buyer-examples";
import MarketMap from "@/components/firmadeal/MarketMap";
import { ListingShelf } from "@/components/firmadeal/ListingShelf";

import FundingInstitutions from "@/components/firmadeal/FundingInstitutions";
import { SaleGuide } from "@/components/firmadeal/SaleGuide";
import { SellerPackage, SellerExpectations } from "@/components/firmadeal/SellerOffer";
import Rechner from "@/app/unternehmenswert/Rechner";
import { getAtlasRegions } from "@/lib/firmadeal-atlas";
import { blogTopic, blogTopics, listBlogPosts } from "@/lib/firmadeal-blog";
import { filters, first, listBusinesses, listSuccessors, pageSize, searchHref, type Query } from "@/lib/firmadeal-catalog";

import { optionalInt } from "@/lib/firmadeal-input";
import { canIndexSite } from "@/lib/firmadeal-seo";
import "./homepage.css";

const categories = [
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

  const searchPath = "/listings";
  const liveIds = new Set(companies.rows.map(item=>item.id));
  const historical = archives.rows.filter(item=>!liveIds.has(item.id)).slice(0, pageSize - companies.rows.length);
  const listings = [...companies.rows, ...historical];
  const listingCount = companies.count + archives.count;
  const samples = localSellerReview() ? featuredBuyerExamples.slice(0, Math.max(0,3-successors.rows.length)) : [];
  const showProfiles = successors.rows.length + samples.length > 0;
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
          <h1 id="start-titel"><span>Nachfolger</span> für Ihren Betrieb finden</h1>
          <p>Starten Sie mit einem kostenlosen Entwurf. Sie entscheiden, wer Ihren Betrieb sieht.</p>
          <div className="fd-actions">
            <Link href="/sell" className="fd-button">Inserat erstellen <ArrowRight size={17} aria-hidden="true"/></Link>
            <Link href="/kaufgesuche" className="fd-text-link">Kaufgesuche ansehen</Link>
          </div>
          <Link className="fd-home-terms" href="/pricing">Einmalig 87 € bei Einreichung · 0 % Provision</Link>
        </header>
        <Rechner home/>
      </div>
    </section>

    <section className="fd-wrap fd-start-section fd-home-marketplace" id="angebote" aria-labelledby="market-offers">
      <header className="fd-start-section-head">
        <h2 id="market-offers">Firmen kaufen</h2>
        <Link className="fd-text-link" href="/listings">Alle {listingCount || ""} Inserate <ArrowRight size={17} aria-hidden="true"/></Link>
      </header>
      <div className="fd-home-discovery">
        <nav className="fd-home-categories" aria-label="Unternehmen nach Branche">
          {categories.map(([sector,label,Icon])=><Link key={label} href={searchHref(searchPath,{sector})}>
            <Icon size={17} strokeWidth={1.7} aria-hidden="true"/>{label}
          </Link>)}
        </nav>
        <details className="fd-home-search">
          <summary><Search size={17} aria-hidden="true"/> <span>Suche</span><span>Branche, Region oder Suchbegriff</span></summary>
          <SearchFields f={f} mode="businesses" action={searchPath} compact/>
        </details>
      </div>
      {(companies.error || archives.error) && <p role="status">Ein Teil der Inserate ist gerade nicht verfügbar.</p>}
      {listings.length ? <ListingShelf>
        {listings.map(item=><BusinessCard key={item.id} item={item} tile/>)}
      </ListingShelf> : <Link className="fd-text-link" href="/kaeufer">Kostenloses Kaufgesuch erstellen →</Link>}
      {historical.length>0 && <p className="fd-home-archive-note">Bei Archivangeboten prüft Firmadeal auf Anfrage die Verfügbarkeit.</p>}
    </section>

    <section className="fd-wrap fd-start-section fd-home-seekers" id="aktuelle-kaufgesuche" aria-labelledby="market-seekers">
      <header className="fd-start-section-head" id="kaufgesuche">
        <h2 id="market-seekers">{showProfiles ? "Wer sucht einen Betrieb?" : "Welchen Betrieb suchen Sie?"}</h2>
        <Link className="fd-text-link" href="/kaufgesuche">{samples.length > 0 && !successors.rows.length ? `Alle ${buyerExamples.length} Beispielprofile` : "Alle Kaufgesuche"} <ArrowRight size={17} aria-hidden="true"/></Link>
      </header>
      {showProfiles ? <div className="fd-start-cards">
        {successors.rows.map(item=><SuccessorCard key={item.id} item={item}/>)}
        {samples.map(item=><BuyerExampleCard key={item.id} item={item}/>)}
      </div> : <p>Geben Sie Branche, Region und Budget an, damit Inhaber Ihnen ihren Betrieb vorstellen können.</p>}
      <Link className={showProfiles ? "fd-text-link fd-home-create-search" : "fd-button fd-home-create-search"} href="/kaeufer">Eigenes Kaufgesuch kostenlos erstellen <ArrowRight size={16}/></Link>
    </section>

    <div className="fd-home-selling-band">
      <SaleGuide/>
      <section className="fd-wrap fd-home-seller-package" id="inseratspreis" aria-labelledby="home-price">
        <div className="fd-home-seller-cta">
          <h2 id="home-price">Ihr Inserat für ein Jahr</h2>
          <p>Vor der Zahlung sehen Sie Ihr fertiges Inserat und wählen die Sichtbarkeit.</p>
          <div className="fd-actions">
            <Link className="fd-button" href="/sell">Kostenlosen Entwurf starten <ArrowRight size={17} aria-hidden="true"/></Link>
            <Link className="fd-text-link" href="/pricing">Preis und Leistung <ArrowRight size={16} aria-hidden="true"/></Link>
          </div>
        </div>
        <SellerPackage/>
        <SellerExpectations/>
      </section>
    </div>

    <FundingInstitutions initialPrice={initialPrice}/>

    <section className="fd-wrap fd-start-section" id="deutschlandkarte" aria-labelledby="regionen-titel">
      <header className="fd-start-section-head">
        <h2 id="regionen-titel">Nachfolge nach Bundesland</h2>
        <Link className="fd-text-link" href="/nachfolge-atlas">Zum Nachfolge-Atlas <ArrowRight size={17} aria-hidden="true"/></Link>
      </header>
      <MarketMap rows={regions} listings={listings.map(({ id, title, region, archived })=>({ id, title, region, archived }))}
        initialState={{ metric: first(query.karte), selected: first(query.land), compared: first(query.vergleich) }}/>
    </section>

    <section className="fd-wrap fd-start-section fd-home-reading" id="ratgeber" aria-labelledby="home-guides">
      <header className="fd-start-section-head">
        <h2 id="home-guides">Ratgeber zur Übergabe</h2>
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
            <ArrowRight size={17} aria-hidden="true"/>
          </Link>;
        }) : guides.map(guide=><Link key={guide.href} className="fd-card fd-home-reading-card" href={guide.href}>
          <span>Ratgeber</span><h3>{guide.title}</h3><p>{guide.copy}</p><ArrowRight size={17} aria-hidden="true"/>
        </Link>)}
      </div>
    </section>
  </div>;
}
