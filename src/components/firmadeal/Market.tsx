import Link from "next/link";
import { ArrowDownRight, ArrowRight, Building2, MapPin, Search, UsersRound } from "lucide-react";
import { budget, filters, first, listBusinesses, listSuccessors, money, pageSize, regions, roles, searchHref, sectors, successorBudgetLabel, successorTitle,
  type Business, type Filters, type Query, type Successor } from "@/lib/firmadeal-catalog";
import { listingPhotos } from "@/lib/firmadeal-photos";
import { ListingCatalogueMarker } from "./ListingDetailActions";
import { BusinessPhoto } from "./BusinessPhoto";
import { SaveSearch, CompareBusinesses } from "./MarketActions";
import { filterBuyerExamples } from "@/data/firmadeal/buyer-examples";
import { optionalInt } from "@/lib/firmadeal-input";
import { BuyerExampleCard } from "./BuyerExamples";
import "./browse-shell.css";

export function BusinessCard({ item, tile=false }: {item: Business;tile?:boolean}) {
  const currency = item.country === "CH" ? "CHF" : "EUR";
  const [cover] = listingPhotos(item.images,item.archived);
  const href = `/listings/${item.id}`;
  const price = item.asking_price === null ? (item.archived ? "Preis nicht angegeben" : "Auf Anfrage") : money(item.asking_price,currency);
  const facts = <dl className="fd-facts"><div><dt>{item.archived?"Früherer Angebotspreis":"Kaufpreis"}</dt><dd>{price}</dd></div>
    {item.employees_range && <div><dt>Beschäftigte</dt><dd>{item.employees_range}</dd></div>}</dl>;
  if (tile) return <article className="fd-market-tile">
    <Link href={href}>
      <div className="fd-market-tile-media">
        {cover ? <BusinessPhoto src={cover} alt=""/> : <div className="fd-market-no-photo"><Building2 size={26} aria-hidden="true"/></div>}
        <span className="fd-market-tile-label">{item.archived ? "Archiv" : "Aktuell"}</span>
      </div>
      <div className="fd-market-tile-copy">
        <p className="fd-meta"><MapPin size={14}/>{item.region || item.country} · {item.category}</p>
        <h3>{item.title}</h3>
        <div className="fd-market-tile-bottom">{facts}<ArrowDownRight size={19} aria-hidden="true"/></div>
      </div>
    </Link>
  </article>;
  return <article className={`fd-card fd-result${cover ? " fd-business-result" : ""}`}>
    {cover ? <Link href={href} aria-label={`Angebot öffnen: ${item.title}`}>
      <BusinessPhoto src={cover} alt=""/>
    </Link> : <div className="fd-card-icon"><MapPin size={20}/></div>}
    <div><p className="fd-meta"><MapPin size={14}/>{item.region || item.country} · {item.category}</p>
      <h3><Link href={href}>{item.title}</Link></h3>
      {item.description&&<p className="fd-excerpt">{item.description}</p>}{facts}
    </div>
    <Link aria-label={`Inserat öffnen: ${item.title}`} className="fd-arrow-button" href={href}><ArrowDownRight size={20}/></Link>
  </article>;
}

export function SuccessorCard({ item }: {item: Successor}) {
  return <article className="fd-card fd-result">
    <div className="fd-card-icon"><UsersRound size={20}/></div>
    <div><p className="fd-meta"><MapPin size={14}/>{item.region} · {roles[item.role]}</p>
      <h3><Link href={`/kaufgesuche/${item.id}`}>{successorTitle(item)}</Link></h3>
      <p className="fd-excerpt">{item.sector}{item.years === null ? "" : ` · ${item.years} Jahre Erfahrung`}</p>
      <dl className="fd-facts"><div><dt>{successorBudgetLabel(item.role)}</dt><dd>{budget(item)}</dd></div>
        <div><dt>Zeithorizont</dt><dd>{item.months ? `Bis ${item.months} Monate` : "Noch offen"}</dd></div></dl>
    </div>
    <Link aria-label={`Profil ansehen: ${successorTitle(item)}`} className="fd-arrow-button" href={`/kaufgesuche/${item.id}`}><ArrowDownRight size={20}/></Link>
  </article>;
}

export function SearchFields({mode,f,compact=false,action,catalogue=false}: {mode:"successors"|"businesses";f:Filters;compact?:boolean;action?:string;catalogue?:boolean}) {
  const isSuccessor = mode === "successors";
  const path = action ?? (isSuccessor ? "/kaufgesuche" : "/listings");
  const roleFilter = <label>Art der Übernahme<select name="role" defaultValue={f.role}><option value="">Alle Rollen</option>{Object.entries(roles).map(([v,l]) => <option key={v} value={v}>{l}</option>)}</select></label>;
  const budgetFilter = <label>{isSuccessor ? "Budget abgleichen" : "Maximaler Kaufpreis"}<input name="max" type="number" min={1} max={1000000000} defaultValue={f.max ?? ""} placeholder={f.region === "Schweiz" ? "CHF" : "EUR"}/><small>{isSuccessor ? "Mit Region und Übernahmeart" : "Mit ausgewählter Region"}</small></label>;
  const sort = <label>Sortieren nach<select name="sort" defaultValue={f.sort}><option value="">Aktualität</option><option value="price">Preis bei gewählter Region</option></select></label>;
  return <form action={path} method="get" className={catalogue ? "fd-browse-search" : compact ? "fd-search-bar fd-market-search" : "fd-filter"}>
    {f.aktuell && <input type="hidden" name="aktuell" value={f.aktuell}/>}
    <label className="fd-search-query">Suchbegriff<input name="q" defaultValue={f.q} placeholder={isSuccessor ? "z. B. Produktionsleitung" : "z. B. Metallbetrieb"}/></label>
    <label>Branche<select name="sector" defaultValue={f.sector}><option value="">Alle Branchen</option>{f.sector && !sectors.includes(f.sector) && <option>{f.sector}</option>}{sectors.map((s) => <option key={s}>{s}</option>)}</select></label>
    <label>Region<select name="region" defaultValue={f.region}><option value="">Alle Regionen</option>{regions.map((r) => <option key={r}>{r}</option>)}</select></label>
    {catalogue ? <details className="fd-browse-refine" open={Boolean(f.role || f.max || f.sort) || undefined}>
      <summary>{isSuccessor ? "Übernahmeart und Budget" : "Preis und Sortierung"}</summary>
      <div className="fd-field-row">{isSuccessor ? roleFilter : sort}{budgetFilter}</div>
    </details> : <>
      {!compact && <>{isSuccessor ? roleFilter : sort}{budgetFilter}</>}
      {compact && isSuccessor && <details className="fd-catalogue-refine" open={Boolean(f.role || f.max) || undefined}>
        <summary>Übernahmeart und Budget</summary><div className="fd-field-row">{roleFilter}{budgetFilter}</div>
      </details>}
    </>}
    <button className="fd-button" type="submit"><Search size={17} aria-hidden="true"/>{catalogue ? "Suchen" : compact ? (isSuccessor ? "Gesuche suchen" : "Angebote suchen") : "Ergebnisse anzeigen"}</button>
  </form>;
}

export async function Market({mode, query}: {mode: "successors" | "businesses"; query: Query}) {
  const isSuccessor = mode === "successors";
  const path = isSuccessor ? "/kaufgesuche" : "/listings";
  const f = filters(query);
  const archivePage = optionalInt(first(query.archivseite), 100_000) ?? 1;
  const [results, archive] = await Promise.all([
    isSuccessor ? listSuccessors(f) : listBusinesses(f),
    isSuccessor ? null : listBusinesses({...f,page:archivePage},pageSize,true),
  ]);
  const examples = isSuccessor ? filterBuyerExamples(f) : [];
  const sharedFilters = {sector:f.sector,region:f.region};
  const pageCount = Math.ceil(results.count / pageSize);
  const archivePageCount = archive ? Math.ceil(archive.count / pageSize) : 0;
  const active = { ...f, page: 1 };
  const archiveHref = (page:number) => searchHref(path,page > 1 ? {...f,archivseite:page} : f) + "#fruehere-inserate";

  return <div className="fd-page fd-browse-shell">
    {!isSuccessor && <ListingCatalogueMarker href={searchHref(path,archivePage > 1 ? {...f,archivseite:archivePage} : f)}/>}
    <div className="fd-browse-band">
      <header className="fd-wrap fd-page-head">
        <h1>Marktplatz für Unternehmensnachfolge</h1>
        <p>{isSuccessor ? "Finden Sie Menschen, die einen Betrieb übernehmen oder sich beteiligen möchten."
          : "Finden Sie Unternehmen zur Übernahme nach Branche, Region und Kaufpreis."}</p>
        <nav className="fd-tabs" aria-label="Marktplatz">
          <Link aria-current={!isSuccessor ? "page" : undefined} href={searchHref("/listings",sharedFilters)}>Unternehmen</Link>
          <Link aria-current={isSuccessor ? "page" : undefined} href={searchHref("/kaufgesuche",sharedFilters)}>Kaufgesuche</Link>
        </nav>
      </header>
    </div>
    <div className="fd-wrap fd-browse-results">
      <SearchFields mode={mode} f={f} action={path} catalogue/>
      <section aria-labelledby="market-current">
        <div className="fd-result-head"><h2 id="market-current">{isSuccessor ? "Aktuelle Kaufgesuche" : "Aktuelle Angebote"}</h2>
          {isSuccessor ? <Link className="fd-text-link" href="/kaeufer">Kaufgesuch erstellen <ArrowRight size={16} aria-hidden="true"/></Link>
            : <SaveSearch href={searchHref(path,{...active,aktuell:"1"})}/>}</div>
        <div className="fd-active-filters">{(["q","role","sector","region","max"] as const).filter(key=>Boolean(f[key])).map(key=>
          <Link className="fd-tag" key={key} href={searchHref(path,{...active,[key]:key==="max" ? null : ""})}>
            {key==="role" && f.role ? roles[f.role as keyof typeof roles] : f[key]} <span aria-label="entfernen">×</span>
          </Link>)}
          {(f.q || f.role || f.sector || f.region || f.max || f.sort) &&
            <Link className="fd-text-link fd-browse-clear" href={path}>Filter zurücksetzen</Link>}
        </div>
        {results.error ? <p className="fd-market-notice" role="status">Die Suche ist vorübergehend nicht verfügbar.</p>
          : !results.rows.length ? <p className="fd-market-notice">{isSuccessor ? "Keine aktuellen Kaufgesuche für diese Auswahl." : "Keine aktuellen Angebote für diese Auswahl."}</p>
          : isSuccessor ? <div className="fd-results fd-browse-buyers">{(results.rows as Successor[]).map(item=><SuccessorCard key={item.id} item={item}/>)}</div>
            : <div className="fd-browse-compare"><CompareBusinesses rows={results.rows as Business[]}>
              {(results.rows as Business[]).map(item=><BusinessCard key={item.id} item={item} tile/>)}
            </CompareBusinesses></div>}
        {pageCount > 1 && <Pagination current={f.page} pages={pageCount} href={page=>searchHref(path,{...f,page})}/>}
      </section>
      {archive && <section className="fd-market-secondary" id="fruehere-inserate" aria-labelledby="market-archive">
        <header><h2 id="market-archive">Frühere Inserate</h2>
          <p>Originale Inserate aus dem Archiv. Die heutige Verfügbarkeit ist unbestätigt.</p></header>
        {archive.error ? <p className="fd-market-notice" role="status">Das Archiv ist vorübergehend nicht verfügbar.</p>
          : archive.rows.length ? <div className="fd-archive-results">{archive.rows.map(item=><BusinessCard key={item.id} item={item} tile/>)}</div>
          : <p className="fd-market-notice">Keine früheren Inserate für diese Auswahl.</p>}
        {archivePageCount > 1 && <Pagination current={archivePage} pages={archivePageCount} href={archiveHref} label="Archivseiten"/>}
      </section>}
      {isSuccessor && examples.length > 0 && <section className="fd-market-secondary" id="beispiele" aria-labelledby="market-examples">
        <header><h2 id="market-examples">Beispiel-Kaufgesuche</h2>
          <p>Fiktive Profile, die zeigen, wie ein Kaufgesuch aufgebaut ist.</p></header>
        <div className="fd-results fd-browse-buyers">{examples.map(item=><BuyerExampleCard key={item.id} item={item}/>)}</div>
      </section>}
    </div>
  </div>;
}

function Pagination({current,pages,href,label="Ergebnisseiten"}: {current:number;pages:number;href:(page:number)=>string;label?:string}) {
  return <nav className="fd-pagination" aria-label={label}>
    {current > 1 && <Link href={href(current-1)}>Zurück</Link>}
    <span>Seite {current} von {pages}</span>
    {current < pages && <Link href={href(current+1)}>Weiter</Link>}
  </nav>;
}
