import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/adminAuth";
import { privateDatabase } from "@/lib/firmadeal-db";
import { money } from "@/lib/firmadeal-format";
import RevenueModel from "./RevenueModel";

export default async function Page() {
  const admin = await requireAdmin();
  if (!admin.ok) notFound();
  const db = privateDatabase();
  if (!db) notFound();
  const today = new Date();
  const start = new Date(Date.UTC(today.getUTCFullYear(),today.getUTCMonth(),1));
  const next = new Date(Date.UTC(today.getUTCFullYear(),today.getUTCMonth()+1,1));
  const {data,error} = await db.rpc("firmadeal_monthly_report",{p_begin:start.toISOString(),p_end:next.toISOString()}).maybeSingle();
  const report = data as {paid:number;gross:number;partial_refunds:number;full_refunds:number;published:number;introductions:number;conversations:number;mature_paid:number;mature_converted:number} | null;
  return <div className="fd-page"><header className="fd-page-head"><h1>Nachfolge und Umsatz</h1>
    <p>{today.toLocaleDateString("de-DE",{month:"long",year:"numeric",timeZone:"UTC"})} · Tatsächliche Ereignisse und separates Planungsszenario</p></header>
    <div className="fd-form">
      <section className="fd-card fd-form"><h2 className="fd-small-title">Ab Plattformstart verfügbare Kennzahlen</h2>
        {report && !error ? <>
          <dl className="fd-facts">
            <div><dt>Bezahlte Betriebe</dt><dd>{report.paid}</dd></div>
            <div><dt>Bestätigtes Brutto vor Erstattungen</dt><dd>{money(report.gross/100)}</dd></div>
            <div><dt>Erstattungen, ganz / teilweise</dt><dd>{report.full_refunds} / {report.partial_refunds}</dd></div>
            <div><dt>Öffentliche Freigaben</dt><dd>{report.published}</dd></div>
            <div><dt>Erstkontakte / mit Antwort</dt><dd>{report.introductions} / {report.conversations}</dd></div>
            <div><dt>Bezahlte Betriebe mit Antwort innerhalb von 30 Tagen</dt><dd>{report.mature_paid ? `${report.mature_converted} von ${report.mature_paid}` : "Keine abgeschlossene Kohorte"}</dd></div>
          </dl><p>Erstattungsbeträge, Nettoumsatz und direkte Kosten benötigen den Abgleich mit den Abrechnungsdaten. Neue Bestellungen bleiben 30 Tage für die Antwortquote offen.</p>
        </> : <p>Die Messdaten konnten nicht geladen werden.</p>}</section>
      <RevenueModel/>
    </div></div>;
}
