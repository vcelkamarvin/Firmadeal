import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Search, ArrowRight, BriefcaseBusiness, FileSearch, MapPin, HeartPulse, Store } from "lucide-react";
import { BusinessCard, SuccessorCard } from "@/components/firmadeal/Market";
import { BuyerProfileList } from "@/components/firmadeal/BuyerExamples";
import { featuredBuyerExamples, buyerExamples } from "@/data/firmadeal/buyer-examples";
import MarketMap from "@/components/firmadeal/MarketMap";
import { ListingShelf } from "@/components/firmadeal/ListingShelf";

import FundingInstitutions, { BankStrip } from "@/components/firmadeal/FundingInstitutions";
import { SaleGuide } from "@/components/firmadeal/SaleGuide";
import { SellerPackage, SellerExpectations } from "@/components/firmadeal/SellerOffer";
import Image from "next/image";
import { listingPrice, listingDurationDays } from "@/lib/firmadeal-payment";
import { listingPhotos } from "@/lib/firmadeal-photos";
import { regions as regionsForSearch } from "@/lib/firmadeal-taxonomy";
import { MarketFilter, MarketEstimate } from "@/components/firmadeal/MarketStart";
import { getAtlasRegions } from "@/lib/firmadeal-atlas";
import { blogTopic, blogTopics, listBlogPosts } from "@/lib/firmadeal-blog";
import { filters, first, listBusinesses, listSuccessors, pageSize, searchHref, type Query } from "@/lib/firmadeal-catalog";

import { optionalInt } from "@/lib/firmadeal-input";
import { canIndexSite } from "@/lib/firmadeal-seo";
import "./homepage.css";

const categories = [
  ["Dienstleistungen", "Service & Beratung", BriefcaseBusiness],
  ["Gesundheit", "Praxen & Pflege", HeartPulse],
  ["Einzelhandel", "Läden & Fachhandel", Store],
] as const;

export const dynamic = "force-dynamic";
export async function generateMetadata({ searchParams }: {searchParams: Promise<Query>}): Promise<Metadata> {
  const query = await searchParams;
  const f = filters(query);
  const title = "Unternehmen bewerten, verkaufen und kaufen";
  const description = `Firmenwert kostenlos schätzen, Kaufgesuche prüfen und den passenden Nachfolger finden. Ein Inserat kostet einmalig ${listingPrice / 100} € für ${listingDurationDays} Tage. Ohne Provision.`;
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

  const liveIds = new Set(companies.rows.map(item=>item.id));
  const historical = archives.rows.filter(item=>!liveIds.has(item.id)).slice(0, pageSize - companies.rows.length);
  const listings = [...companies.rows, ...historical];
  const listingCount = companies.count + archives.count;
  const initialPrice = optionalInt(first(query.kaufpreis), 1_000_000_000) ?? undefined;
  const posts = blog.data?.slice(0, 3) ?? [];
  const guides = [
    { href: "/nachfolge-ratgeber", title: "Unternehmensverkauf vorbereiten", copy: "Welche Unterlagen und Entscheidungen Sie für erste Gespräche brauchen." },
    { href: "/nachfolge-ratgeber/maschinenbau", title: "Einen Produktionsbetrieb übernehmen", copy: "So prüfen Sie Auftragsbestand, Maschinen und Investitionsbedarf." },
    { href: "/nachfolge-ratgeber/kfz-werkstatt", title: "Eine Werkstatt bewerten", copy: "Wie Geräte, Miete und Stammkunden zum Unternehmenswert beitragen." },
  ];

  return <div className="fd-page fd-start fd-market-home fd-seller-home">
    <section className="fm-hero" id="bewertung" aria-labelledby="start-titel">
      <div className="fd-wrap fm-grid">
        <header className="fm-intro">
          <Link className="fm-status" href="#angebote">
            <i aria-hidden/>{listingCount ? listingCount+" Inserate im Katalog" : "Firmen und Kaufgesuche"} · Deutschland, Österreich & Schweiz
          </Link>
          <h1 id="start-titel">Firma verkaufen.<br/><em>Nachfolger finden.</em></h1>
          <p>{listingDurationDays} Tage für {listingPrice / 100} €. Ohne Provision. <Link href="/sell">Entwurf kostenlos erstellen <ArrowRight size={16} aria-hidden/></Link></p>
          <form action="/listings" method="get" role="search" className="fm-search">
            <label><Search size={18} aria-hidden/>
              <input name="q" maxLength={70} type="search" placeholder="Firma, Branche oder Stichwort" aria-label="Firma, Branche oder Stichwort"/>
            </label>
            <label><MapPin size={17} aria-hidden/>
              <select aria-label="Region" name="region" defaultValue="">
                <option value="">Alle Regionen</option>
                {regionsForSearch.map(name=><option key={name}>{name}</option>)}
              </select>
            </label>
            <button type="submit">Firmen finden <ArrowRight size={16} aria-hidden/></button>
          </form>
          <nav className="fm-chips" aria-label="Direkt zum Marktplatz">
            <Link href="/listings">Alle Firmen <ArrowRight size={14} aria-hidden/></Link>
            <Link href="/kaufgesuche">Kaufgesuche</Link>
            <Link href="/listings?region=Bayern">Bayern</Link>
            <Link href="/listings?region=Berlin">Berlin</Link>
          </nav>
        </header>
        <MarketEstimate/>
      </div>
    </section>
    <BankStrip/>
    <nav className="fd-wrap fm-shortcuts" aria-label="Unternehmen nach Branche">
      {categories.map(([sector,description,Icon])=>{
        const item=listings.find(b=>b.category===sector && listingPhotos(b.images,b.archived).length);
        const photo=item && listingPhotos(item.images,item.archived)[0];
        return <Link key={sector} href={searchHref("/listings",{sector})}>
          {photo?<Image unoptimized src={photo} alt="" width={54} height={54}/>:<Icon size={24} aria-hidden/>}
          <span>{sector}<small>{description}</small></span>
        </Link>;
      })}
      <Link href="/kaeufer"><span className="fm-buyer-icon"><FileSearch size={25} aria-hidden/></span><span>Kaufgesuch<small>Kostenlos erstellen →</small></span></Link>
    </nav>
    <section className="fd-wrap fd-start-section fd-home-marketplace" id="angebote" aria-labelledby="market-offers">
      <header className="fd-start-section-head">
        <h2 id="market-offers">Firmen kaufen {listingCount>0&&<small>{listingCount}</small>}</h2>
        <div className="fm-controls"><Link className="fd-text-link" href="/listings">Alle Inserate <ArrowRight size={16} aria-hidden/></Link><MarketFilter/></div>
      </header>
      {historical.length>0 && <p className="fd-home-archive-note">{companies.rows.length ? "Frühere Inserate folgen auf die aktuellen Angebote." : "Frühere Inserate. Verfügbarkeit auf Anfrage."}</p>}
      {(companies.error || archives.error) && <p role="status">Ein Teil der Inserate ist gerade nicht verfügbar.</p>}
      {listings.length ? <ListingShelf>
        {listings.map(item=><BusinessCard key={item.id} item={item} tile homepage/>)}
      </ListingShelf> : <Link className="fd-text-link" href="/kaeufer">Kostenloses Kaufgesuch erstellen →</Link>}
    </section>

    <section className="fd-wrap fd-start-section fd-home-seekers" id="aktuelle-kaufgesuche" aria-labelledby="market-seekers">
      <header className="fd-start-section-head" id="kaufgesuche">
        <h2 id="market-seekers">Kaufgesuche</h2>
        <Link className="fd-text-link" href="/kaufgesuche">{successors.rows.length ? "Alle Kaufgesuche" : `Alle ${buyerExamples.length} Profile`} <ArrowRight size={17} aria-hidden="true"/></Link>
      </header>
      {successors.rows.length > 0 && <div className="fd-start-cards">
        {successors.rows.map(item=><SuccessorCard key={item.id} item={item}/>)}
      </div>}
      <BuyerProfileList items={featuredBuyerExamples} className="fd-start-cards" afterLive={successors.rows.length > 0}/>
      <Link className="fd-text-link fd-home-create-search" href="/kaeufer">Eigenes Kaufgesuch kostenlos erstellen <ArrowRight size={16}/></Link>
    </section>

    <div className="fd-home-selling-band">
      <SaleGuide/>
      <section className="fd-wrap fd-home-seller-package" id="inseratspreis" aria-labelledby="home-price">
        <div className="fd-home-seller-cta">
          <h2 id="home-price">Wer soll Ihr Inserat sehen?</h2>
          <p>Wählen Sie einzelne Käufer aus oder lassen Sie Ihr Inserat nach Prüfung im Katalog veröffentlichen.</p>
          <div className="fd-actions">
            <Link className="fd-button" href="/sell">Inserat kostenlos entwerfen <ArrowRight size={17} aria-hidden="true"/></Link>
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
        <h2 id="home-guides">Praxiswissen zur Übergabe</h2>
        <div className="fd-actions">
          <Link className="fd-text-link" href="/nachfolge-ratgeber">Ratgeber <ArrowRight size={17} aria-hidden="true"/></Link>
          <Link className="fd-text-link" href="/blog">Zum Blog <ArrowRight size={17} aria-hidden="true"/></Link>
        </div>
      </header>
      <div className="fd-start-cards">
        {posts.length > 0 ? posts.map(post=>{
          const topic = blogTopic(post.category, post.slug);
          return <Link key={post.slug} className="fd-card fd-home-reading-card" href={`/blog/${post.slug}`}>
            <span>{topic ? blogTopics[topic].label : "Nachfolge"}{post.reading_time_minutes > 0 && ` · ${post.reading_time_minutes} Min.`}</span><h3>{post.title}</h3>
            <ArrowRight size={17} aria-hidden="true"/>
          </Link>;
        }) : guides.map(guide=><Link key={guide.href} className="fd-card fd-home-reading-card" href={guide.href}>
          <span>Ratgeber</span><h3>{guide.title}</h3><p>{guide.copy}</p><ArrowRight size={17} aria-hidden="true"/>
        </Link>)}
      </div>
    </section>
  </div>;
}
