import Link from "next/link";
import { ArrowDownRight, ArrowRight, Building2, MapPin, Search, UsersRound } from "lucide-react";
import { budget, filters, listBusinesses, listSuccessors, money, pageSize, regions, roles, searchHref, sectors, successorTitle,
  type Business, type Filters, type Query, type Successor } from "@/lib/firmadeal-catalog";
import { listingPhotos } from "@/lib/firmadeal-photos";
import { previewSuccessorPageSize,usePreviewSuccessors } from "@/lib/firmadeal-preview-successors";
import { ListingCatalogueMarker } from "./ListingDetailActions";
import { BusinessPhoto } from "./BusinessPhoto";
import { SaveSearch, CompareBusinesses } from "./MarketActions";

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
      <dl className="fd-facts"><div><dt>{item.role === "lease" ? "Pacht pro Monat" : item.role === "investor" ? "Investitionsbetrag" : "Kaufbudget"}</dt><dd>{budget(item)}</dd></div>
        <div><dt>Zeithorizont</dt><dd>{item.months ? `Bis ${item.months} Monate` : "Noch offen"}</dd></div></dl>
    </div>
    <Link aria-label={`Profil ansehen: ${successorTitle(item)}`} className="fd-arrow-button" href={`/kaufgesuche/${item.id}`}><ArrowDownRight size={20}/></Link>
  </article>;
}

export function SearchFields({mode,f,compact=false,action}: {mode:"successors"|"businesses";f:Filters;compact?:boolean;action?:string}) {
  const isSuccessor = mode === "successors";
  const path = action ?? (isSuccessor ? "/kaufgesuche" : "/listings");
  const roleFilter = <label>Art der Übernahme<select name="role" defaultValue={f.role}><option value="">Alle Rollen</option>{Object.entries(roles).map(([v,l]) => <option key={v} value={v}>{l}</option>)}</select></label>;
  const budgetFilter = <label>{isSuccessor ? "Budget abgleichen" : "Maximaler Kaufpreis"}<input name="max" type="number" min={1} max={1000000000} defaultValue={f.max ?? ""} placeholder={f.region === "Schweiz" ? "CHF" : "EUR"}/><small>{isSuccessor ? "Mit Region und Übernahmeart" : "Mit ausgewählter Region"}</small></label>;
  return <form action={path} method="get" className={compact ? "fd-search-bar fd-market-search" : "fd-filter"}>
    {f.aktuell && <input type="hidden" name="aktuell" value={f.aktuell}/>}
    <label className="fd-search-query">Suchbegriff<input name="q" defaultValue={f.q} placeholder={isSuccessor ? "z. B. Produktionsleitung" : "z. B. Metallbetrieb"}/></label>
    <label>Branche<select name="sector" defaultValue={f.sector}><option value="">Alle Branchen</option>{f.sector && !sectors.includes(f.sector) && <option>{f.sector}</option>}{sectors.map((s) => <option key={s}>{s}</option>)}</select></label>
    <label>Region<select name="region" defaultValue={f.region}><option value="">Alle Regionen</option>{regions.map((r) => <option key={r}>{r}</option>)}</select></label>
    {!compact && isSuccessor && roleFilter}
    {!compact && !isSuccessor && <label>Sortieren nach<select name="sort" defaultValue={f.sort}><option value="">Aktualität</option><option value="price">Preis bei gewählter Region</option></select></label>}
    {!compact && budgetFilter}
    {compact && isSuccessor && <details className="fd-catalogue-refine" open={Boolean(f.role || f.max) || undefined}>
      <summary>Übernahmeart und Budget</summary><div className="fd-field-row">{roleFilter}{budgetFilter}</div>
    </details>}
    <button className="fd-button" type="submit"><Search size={17}/>{compact ? (isSuccessor ? "Gesuche suchen" : "Angebote suchen") : "Ergebnisse anzeigen"}</button>
  </form>;
}

export async function Market({mode, query, archive=false}: {mode: "successors" | "businesses"; query: Query; archive?:boolean}) {
  const isSuccessor = mode === "successors";
  const path = isSuccessor ? "/kaufgesuche" : archive ? "/listings/archiv" : "/listings";
  const f = filters(query);
  if (!isSuccessor) f.aktuell = archive ? "" : f.aktuell;
  const limit = isSuccessor && usePreviewSuccessors ? previewSuccessorPageSize : pageSize;
  const result = await (isSuccessor ? listSuccessors(f,limit) : listBusinesses(f,limit,archive));
  const alternatives = await Promise.all(!result.count && !result.error
    ? (["q","role","sector","region","max"] as const).filter((k) => Boolean(f[k])).map(async (key) => {
        const relaxed = { ...f, [key]: key === "max" ? null : "", page: 1 };
        const { count } = await (isSuccessor ? listSuccessors(relaxed, 1) : listBusinesses(relaxed,1,archive));
        return { key, count, href: searchHref(path, relaxed) };
      }) : []);
  const alternative = alternatives.find((entry) => entry.count);
  const label = { q: "Suchbegriff", role: "Übernahmeart", sector: "Branche", region: "Region", max: "Preisgrenze" };
  const pageCount = Math.ceil(result.count / limit);

  return <div className="fd-page">
    {!isSuccessor&&<ListingCatalogueMarker href={searchHref(path,f)}/>}
    <header className="fd-wrap fd-page-head">
      <h1>{isSuccessor ? "Kaufgesuche" : archive ? "Frühere Inserate" : "Unternehmen zur Übernahme"}</h1>
      {archive && <p>Originale Inserate aus dem früheren Marktplatz. Verfügbarkeit und Preise sind historisch.</p>}
      <div className="fd-tabs">
        <Link aria-current={!isSuccessor&&!archive ? "page" : undefined} href="/listings?aktuell=1">Aktuelle Angebote</Link>
        <Link aria-current={archive ? "page" : undefined} href="/listings/archiv">Frühere Inserate</Link>
        <Link aria-current={isSuccessor ? "page" : undefined} href="/kaufgesuche">Kaufgesuche</Link>
      </div>
    </header>
    <div className="fd-wrap fd-catalogue">
      <div className="fd-catalogue-mobile-search"><SearchFields mode={mode} f={f} action={path} compact/></div>
      <aside className="fd-desktop-filter fd-card"><h2>Suchfilter</h2><SearchFields mode={mode} f={f} action={path}/>
        <Link href={searchHref(path,{aktuell:f.aktuell})}>Filter zurücksetzen</Link></aside>
      <section>
        <div className="fd-result-head"><h2>{result.error ? "Suchergebnisse" : `${result.count.toLocaleString("de-DE")} ${isSuccessor ? (result.count === 1 ? "Kaufgesuch" : "Kaufgesuche") : archive ? "frühere Inserate" : "Unternehmen"}`}</h2>
          {!isSuccessor && !archive && <SaveSearch href={searchHref(path, {...f, page: 1})}/>}</div>
        <div className="fd-active-filters">{(["q","role","sector","region","max"] as const).filter((k) => Boolean(f[k])).map((key) =>
          <Link className="fd-tag" key={key} href={searchHref(path, { ...f, [key]: key === "max" ? null : "", page: 1 })}>
            {key === "role" && f.role ? roles[f.role as keyof typeof roles] : f[key]} <span aria-label="entfernen">×</span>
          </Link>)}</div>
        {result.error ? <div className="fd-card fd-empty" role="status"><h3>Die Suche ist vorübergehend nicht verfügbar.</h3>
          <p>Bitte laden Sie die Seite erneut.</p></div>
          : !result.rows.length ? <div className="fd-card fd-empty"><Search size={26}/>
            <h3>{f.page > 1 ? "Diese Ergebnisseite ist leer" : "Aktuell keine passenden Treffer"}</h3>
            {!isSuccessor && !archive && <Link className="fd-text-link" href={searchHref("/listings/archiv",{...f,aktuell:"",page:1})}>Frühere Inserate ansehen <ArrowRight size={16}/></Link>}
            {alternative && <Link className="fd-text-link" href={alternative.href}>{label[alternative.key]} entfernen · {alternative.count} Treffer <ArrowRight size={16}/></Link>}
            <Link className="fd-text-link" href={isSuccessor ? "/sell" : "/kaeufer"}>{isSuccessor ? "Kostenlosen Entwurf beginnen" : "Kostenloses Kaufgesuch anlegen"} <ArrowRight size={16}/></Link>
          </div> : <div className={archive?"fd-archive-results":"fd-results"}>{isSuccessor
            ? (result.rows as Successor[]).map((item) => <SuccessorCard key={item.id} item={item}/>)
            : archive ? (result.rows as Business[]).map(item=><BusinessCard key={item.id} item={item} tile/>)
            : <CompareBusinesses rows={result.rows as Business[]}>{(result.rows as Business[]).map((item) => <BusinessCard key={item.id} item={item}/>)}</CompareBusinesses>}</div>}
        {pageCount > 1 && <nav className="fd-pagination" aria-label="Ergebnisseiten">
          {f.page > 1 && <Link href={searchHref(path,{...f,page:f.page-1})}>Zurück</Link>}
          <span>Seite {f.page} von {pageCount}</span>
          {f.page < pageCount && <Link href={searchHref(path,{...f,page:f.page+1})}>Weiter</Link>}
        </nav>}
      </section>
    </div>
  </div>;
}
