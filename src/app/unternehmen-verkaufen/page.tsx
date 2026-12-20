import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";

export const metadata:Metadata = {title:"Unternehmen verkaufen und einen Nachfolger finden",description:"Entwerfen Sie Ihr Inserat kostenlos, lernen Sie Nachfolger kennen und bestimmen Sie selbst, wie Sie Ihren Betrieb vorstellen.",alternates:{canonical:"/unternehmen-verkaufen"}};

export default function Page() {
  return <div className="fd-page"><header className="fd-wrap fd-home-hero">
    <div className="fd-hero-copy"><p className="fd-kicker">Für Eigentümer</p><h1>Die Übergabe Ihres Betriebs beginnt mit einem Gespräch.</h1>
      <p className="fd-hero-lead">Prüfen Sie aktuelle Kaufgesuche und bereiten Sie eine vertrauliche Vorstellung Ihres Betriebs vor.</p>
      <div className="fd-actions"><Link href="/sell" className="fd-button">Kostenlosen Entwurf beginnen <ArrowRight size={17}/></Link>
        <Link href="/kaufgesuche" className="fd-button fd-button-outline">Kaufgesuche ansehen</Link></div></div>
    <figure className="fd-hero-image"><Image src="/firmadeal/handover-workshop-1280.webp" width={1280} height={853} alt="Prüfung eines Werkstücks im Betrieb" unoptimized/><figcaption>Symbolbild · Betriebsübergabe</figcaption></figure>
  </header><div className="fd-wrap fd-home-section fd-three">
    <section className="fd-card fd-prose"><h2>Entwurf erstellen</h2><p>Halten Sie Branche, Größenordnung, die Rolle des künftigen Inhabers und Ihre Wünsche zur Übergabe fest.</p></section>
    <section className="fd-card fd-prose"><h2>Sichtbarkeit bestimmen</h2><p>Stellen Sie Ihren Betrieb gezielt vor oder geben Sie ein anonymisiertes Inserat zur Prüfung frei. Sie sehen die Angaben vor der Einreichung.</p></section>
    <section className="fd-card fd-prose"><h2>Kontakt anbahnen</h2><p>Einmalig 87 € nach Ihrer Zahlungsbestätigung. Über die Nachrichtenfunktion entscheiden Sie selbst, ob und wie Sie das Gespräch fortsetzen.</p></section>
  </div></div>;
}
