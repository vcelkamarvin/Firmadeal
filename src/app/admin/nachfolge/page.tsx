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
  const range = {p_begin:start.toISOString(),p_end:next.toISOString()};
  const [{data,error},{data:funnelData,error:funnelError}] = await Promise.all([
    db.rpc("firmadeal_monthly_report",range).maybeSingle(),
    db.rpc("firmadeal_operational_funnel",range).maybeSingle(),
  ]);
  const report = data as {paid:number;gross:number;partial_refunds:number;full_refunds:number;published:number;introductions:number;conversations:number;mature_paid:number;mature_converted:number} | null;
  const funnel = funnelData as {saved_drafts:number;prepared_checkouts:number;confirmed_payments:number;public_approvals:number;
    buyer_enquiries:number;mature_buyer_enquiries:number;replied_in_seven_days:number;archive_reactivations:number} | null;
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
      <section className="fd-card fd-form"><h2 className="fd-small-title">Inserate und Anfragen</h2>
        {funnel && !funnelError ? <>
          <dl className="fd-facts">
            <div><dt>Im Monat begonnene und gespeicherte Entwürfe</dt><dd>{funnel.saved_drafts}</dd></div>
            <div><dt>Mit vorbereiteter Zahlung / bestätigt</dt><dd>{funnel.prepared_checkouts} / {funnel.confirmed_payments}</dd></div>
            <div><dt>Öffentlich freigegebene Entwürfe</dt><dd>{funnel.public_approvals}</dd></div>
            <div><dt>Anfragen von Kaufinteressenten</dt><dd>{funnel.buyer_enquiries}</dd></div>
            <div><dt>Antwort der Anbieterseite innerhalb von sieben Tagen</dt><dd>{funnel.mature_buyer_enquiries
              ? `${funnel.replied_in_seven_days} von ${funnel.mature_buyer_enquiries}` : "Noch keine auswertbaren Anfragen"}</dd></div>
            <div><dt>Reaktivierte Archivinserate</dt><dd>{funnel.archive_reactivations}</dd></div>
          </dl>
          <p>Die Antwortquote berücksichtigt Anfragen, die mindestens sieben Tage zurückliegen. Gespeicherte Entwürfe werden nach Erstellungsmonat gruppiert.</p>
        </> : <p>Die Auswertung konnte nicht geladen werden.</p>}
      </section>
      <RevenueModel/>
    </div></div>;
}
