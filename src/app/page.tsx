import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Building2, Calculator, ChevronRight, Handshake, Map, ShieldCheck, UsersRound } from "lucide-react";
import { BusinessCard, SearchFields, SuccessorCard } from "@/components/firmadeal/Market";
import { filters, listBusinesses, listSuccessors } from "@/lib/firmadeal-catalog";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Unternehmensnachfolge und Betriebsübergabe",
  description: "Finden Sie Menschen, die Ihren Betrieb weiterführen möchten. Prüfen Sie Kaufgesuche und erstellen Sie Ihren Entwurf kostenlos.",
  alternates: { canonical: "/" },
};

const tools = [
  { icon: Calculator, href: "/unternehmenswert", title: "Unternehmenswert berechnen", description: "Ein erster Richtwert für Ihren Betrieb, direkt aus Ihren Zahlen." },
  { icon: Map, href: "/nachfolge-atlas", title: "Nachfolge-Atlas Deutschland", description: "Wie viele Übergaben in den 16 Bundesländern erwartet werden." },
  { icon: Handshake, href: "/nachfolge-ratgeber", title: "Übergabe vorbereiten", description: "Checklisten, Finanzierung und Anlaufstellen für die nächsten Schritte." },
];

export default async function HomePage() {
  const criteria = filters({});
  const [successors, companies] = await Promise.all([listSuccessors(criteria, 3), listBusinesses(criteria, 3)]);
  return <div className="fd-page">
    <section className="fd-wrap fd-home-hero">
      <div className="fd-hero-copy">
        <p className="fd-kicker"><span/> Unternehmensnachfolge im Mittelstand</p>
        <h1>Wer führt Ihren Betrieb <em>weiter?</em></h1>
        <p className="fd-hero-lead">Lernen Sie Menschen kennen, die Verantwortung für einen Betrieb wie Ihren übernehmen möchten.</p>
        <div className="fd-actions">
          <Link className="fd-button" href="/kaufgesuche">Nachfolger finden <ArrowRight size={18}/></Link>
          <Link className="fd-button fd-button-outline" href="/listings">Betriebe entdecken</Link>
        </div>
        <p className="fd-discretion"><ShieldCheck size={17}/> Sie entscheiden, wer Ihren Firmennamen erfährt.</p>
      </div>
      <figure className="fd-hero-image">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/firmadeal/handover-workshop-1280.webp" srcSet="/firmadeal/handover-workshop-720.webp 720w, /firmadeal/handover-workshop-1280.webp 1280w"
          sizes="(max-width: 760px) 100vw, 52vw" alt="Zwei Personen prüfen gemeinsam ein Werkstück in einer Werkstatt" fetchPriority="high" width={1280} height={853}/>
        <figcaption>Symbolbild · Betriebsübergabe</figcaption>
        <span className="fd-image-corner" aria-hidden="true"><ArrowDownRight size={27}/></span>
      </figure>
    </section>
    <div className="fd-wrap"><SearchFields f={criteria} mode="successors" compact/></div>
    <div className="fd-wrap fd-trust"><span><ShieldCheck size={17}/> Vertraulicher Entwurf</span><span><UsersRound size={17}/> Kaufgesuche kostenlos</span><span><Building2 size={17}/> 87 € einmalig · 0 % Verkaufsprovision</span></div>

    <section className="fd-wrap fd-home-section" id="kaufgesuche">
      <div className="fd-section-head"><div><p className="fd-kicker">Für Inhaberinnen und Inhaber</p><h2>Nachfolger kennenlernen</h2></div>
        <Link className="fd-text-link" href="/kaufgesuche">Alle Kaufgesuche <ArrowUpRight size={18}/></Link></div>
      {successors.rows.length ? <div className="fd-three">{successors.rows.map(item => <SuccessorCard key={item.id} item={item}/>)}</div>
        : <div className="fd-card fd-home-empty"><div className="fd-card-icon"><UsersRound size={25}/></div><div>
          <h3>{successors.error ? "Kaufgesuche sind vorübergehend nicht verfügbar" : "Derzeit keine öffentlichen Kaufgesuche"}</h3>
          <p>Sie möchten selbst einen Betrieb übernehmen? Legen Sie Ihr Gesuch kostenlos an und wählen Sie, wer es sehen darf.</p></div>
          <Link className="fd-button fd-button-outline" href="/kaeufer">Kaufgesuch anlegen <ChevronRight size={17}/></Link>
        </div>}
    </section>

    <section className="fd-wrap fd-lanes">
      <article className="fd-lane fd-lane-owner">
        <p className="fd-kicker">Für Eigentümer</p><h2>Einen Betrieb übergeben</h2>
        <p>Beschreiben Sie Ihren Betrieb vertraulich. Prüfen Sie, wie eine Vorstellung aussieht, und entscheiden Sie dann, ob Sie ihn einreichen.</p>
        <Link className="fd-text-link" href="/unternehmen-verkaufen">Zur Betriebsübergabe <ArrowUpRight size={18}/></Link>
      </article>
      <article className="fd-lane fd-lane-buyer">
        <p className="fd-kicker">Für Nachfolger</p><h2>Einen Betrieb übernehmen</h2>
        <p>Halten Sie fest, was Sie übernehmen möchten, welche Erfahrung Sie mitbringen und in welcher Region Sie suchen.</p>
        <Link className="fd-text-link" href="/kaeufer">Kostenloses Gesuch erstellen <ArrowUpRight size={18}/></Link>
      </article>
    </section>

    {!!companies.rows.length && <section className="fd-wrap fd-home-section">
      <div className="fd-section-head"><h2>Unternehmen zur Übernahme</h2><Link className="fd-text-link" href="/listings">Alle Unternehmen <ArrowUpRight size={18}/></Link></div>
      <div className="fd-three">{companies.rows.map(item => <BusinessCard key={item.id} item={item}/>)}</div>
    </section>}

    <section className="fd-wrap fd-home-section fd-resources">
      <div className="fd-section-head"><h2>Orientierung für Ihre Übergabe</h2></div>
      <div className="fd-three">{tools.map(({icon: Icon, href, title, description}) => <Link key={href} href={href} className="fd-card fd-tool">
        <span className="fd-tool-icons"><Icon size={22}/><ArrowUpRight size={17}/></span>
        <h3>{title}</h3><p>{description}</p>
      </Link>)}</div>
    </section>
  </div>;
}
