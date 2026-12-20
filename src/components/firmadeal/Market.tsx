import Link from "next/link";
import { ArrowDownRight, ArrowRight, BriefcaseBusiness, MapPin, Search, UsersRound } from "lucide-react";
import { budget, filters, listBusinesses, listSuccessors, money, pageSize, regions, roles, searchHref, sectors, successorTitle,
  type Business, type Filters, type Query, type Successor } from "@/lib/firmadeal-catalog";
import { SaveSearch, CompareBusinesses } from "./MarketActions";

export function BrandMark() {
  return <svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><rect width="40" height="40" rx="8" fill="currentColor"/><path d="M12 32V10h17v5H17v4h9v5h-9v8h-5Z" fill="#F7F6F1"/><path d="m27 28 5-5v5h-5Z" fill="#BDAE76"/></svg>;
}

export function BusinessCard({ item }: {item: Business}) {
  const currency = item.country === "CH" ? "CHF" : "EUR";
  return <article className="fd-card fd-result">
    <div className="fd-card-icon"><BriefcaseBusiness size={19}/></div>
    <div><p className="fd-meta"><MapPin size={14}/>{item.region || item.country} · {item.category}</p>
      <h3><Link href={`/listings/${item.id}`}>{item.title}</Link></h3>
      <p className="fd-excerpt">{item.description}</p>
      <dl className="fd-facts"><div><dt>Kaufpreis</dt><dd>{item.asking_price === null ? "Auf Anfrage" : money(item.asking_price, currency)}</dd></div>
        <div><dt>Beschäftigte</dt><dd>{item.employees_range ?? "Keine Angabe"}</dd></div></dl>
    </div>
    <Link aria-label={`Inserat öffnen: ${item.title}`} className="fd-arrow-button" href={`/listings/${item.id}`}><ArrowDownRight size={20}/></Link>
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

export function SearchFields({ mode, f, compact = false }: {mode: "successors" | "businesses"; f: Filters; compact?: boolean}) {
  const isSuccessor = mode === "successors";
  const path = isSuccessor ? "/kaufgesuche" : "/listings";
  return <form action={path} method="get" className={compact ? "fd-search-bar" : "fd-filter"}>
    {!compact && <label>Suchbegriff<input name="q" defaultValue={f.q} placeholder={isSuccessor ? "z. B. Produktionsleitung" : "z. B. Metallbetrieb"}/></label>}
    <label>Branche<select name="sector" defaultValue={f.sector}><option value="">Alle Branchen</option>{f.sector && !sectors.includes(f.sector) && <option>{f.sector}</option>}{sectors.map((s) => <option key={s}>{s}</option>)}</select></label>
    <label>Region<select name="region" defaultValue={f.region}><option value="">Alle Regionen</option>{regions.map((r) => <option key={r}>{r}</option>)}</select></label>
    {!compact && isSuccessor && <label>Art der Übernahme<select name="role" defaultValue={f.role}><option value="">Alle Rollen</option>{Object.entries(roles).map(([v,l]) => <option key={v} value={v}>{l}</option>)}</select></label>}
    {!compact && !isSuccessor && <label>Sortieren nach<select name="sort" defaultValue={f.sort}><option value="">Aktualität</option><option value="price">Preis bei gewählter Region</option></select></label>}
    {!compact && <label>{isSuccessor ? "Budget abgleichen" : "Maximaler Kaufpreis"}<input name="max" type="number" min={1} max={1000000000} defaultValue={f.max ?? ""} placeholder={f.region === "Schweiz" ? "CHF" : "EUR"}/><small>{isSuccessor ? "Mit Region und Übernahmeart" : "Mit ausgewählter Region"}</small></label>}
    <button className="fd-button" type="submit"><Search size={17}/>{compact ? "Nachfolger suchen" : "Ergebnisse anzeigen"}</button>
  </form>;
}

export async function Market({mode, query}: {mode: "successors" | "businesses"; query: Query}) {
  const isSuccessor = mode === "successors";
  const path = isSuccessor ? "/kaufgesuche" : "/listings";
  const f = filters(query);
  const result = await (isSuccessor ? listSuccessors(f) : listBusinesses(f));
  const alternatives = await Promise.all(!result.count && !result.error
    ? (["q","role","sector","region","max"] as const).filter((k) => Boolean(f[k])).map(async (key) => {
        const relaxed = { ...f, [key]: key === "max" ? null : "", page: 1 };
        const { count } = await (isSuccessor ? listSuccessors(relaxed, 1) : listBusinesses(relaxed, 1));
        return { key, count, href: searchHref(path, relaxed) };
      }) : []);
  const alternative = alternatives.find((entry) => entry.count);
  const label = { q: "Suchbegriff", role: "Übernahmeart", sector: "Branche", region: "Region", max: "Preisgrenze" };
  const pageCount = Math.ceil(result.count / pageSize);

  return <div className="fd-page">
    <header className="fd-wrap fd-page-head">
      <Link href="/" className="fd-crumb">Firmadeal</Link>
      <h1>{isSuccessor ? "Wer soll Ihren Betrieb weiterführen?" : "Finden Sie einen Betrieb zur Übernahme."}</h1>
      <p>{isSuccessor ? "Lernen Sie Menschen kennen, die selbst übernehmen möchten. Filtern Sie gezielt nach Branche, Region und Rolle." : "Durchsuchen Sie freigegebene Angebote für Deutschland, Österreich und die Schweiz."}</p>
      <div className="fd-tabs"><Link aria-current={!isSuccessor ? "page" : undefined} href="/listings">Unternehmen</Link>
        <Link aria-current={isSuccessor ? "page" : undefined} href="/kaufgesuche">Nachfolger & Investoren</Link></div>
    </header>
    <div className="fd-wrap fd-catalogue">
      <details className="fd-mobile-filter"><summary>Suchfilter</summary><SearchFields mode={mode} f={f}/></details>
      <aside className="fd-desktop-filter fd-card"><h2>Suchfilter</h2><SearchFields mode={mode} f={f}/>
        <Link href={path}>Filter zurücksetzen</Link></aside>
      <section>
        <div className="fd-result-head"><h2>{result.error ? "Suchergebnisse" : `${result.count.toLocaleString("de-DE")} ${isSuccessor ? (result.count === 1 ? "Kaufgesuch" : "Kaufgesuche") : "Unternehmen"}`}</h2>
          {!isSuccessor && <SaveSearch href={searchHref(path, {...f, page: 1})}/>}</div>
        <div className="fd-active-filters">{(["q","role","sector","region","max"] as const).filter((k) => Boolean(f[k])).map((key) =>
          <Link className="fd-tag" key={key} href={searchHref(path, { ...f, [key]: key === "max" ? null : "", page: 1 })}>
            {key === "role" && f.role ? roles[f.role as keyof typeof roles] : f[key]} <span aria-label="entfernen">×</span>
          </Link>)}</div>
        {result.error ? <div className="fd-card fd-empty" role="status"><h3>Die Suche ist vorübergehend nicht verfügbar.</h3>
          <p>Bitte laden Sie die Seite erneut.</p></div>
          : !result.rows.length ? <div className="fd-card fd-empty"><Search size={26}/>
            <h3>{f.page > 1 ? "Diese Ergebnisseite ist leer" : "Aktuell keine passenden Treffer"}</h3>
            <p>{isSuccessor ? "Hier erscheinen nur bestätigte, zur Veröffentlichung freigegebene Kaufgesuche." : "Hier erscheinen nur freigegebene Unternehmensangebote. Speichern Sie Ihre Kriterien, um später weiterzusuchen."}</p>
            {alternative && <Link className="fd-text-link" href={alternative.href}>{label[alternative.key]} entfernen · {alternative.count} Treffer <ArrowRight size={16}/></Link>}
            <Link className="fd-text-link" href={isSuccessor ? "/sell" : "/kaeufer"}>{isSuccessor ? "Kostenlosen Entwurf beginnen" : "Kostenloses Kaufgesuch anlegen"} <ArrowRight size={16}/></Link>
          </div> : <div className="fd-results">{isSuccessor
            ? (result.rows as Successor[]).map((item) => <SuccessorCard key={item.id} item={item}/>)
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
