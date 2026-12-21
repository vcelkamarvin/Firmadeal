import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArchiveConfirmation } from "@/components/firmadeal/ArchiveConfirmation";
import { requireAdmin } from "@/lib/adminAuth";
import { privateDatabase } from "@/lib/firmadeal-db";
import { archiveReviewNotes } from "@/lib/firmadeal-analysis";

export const metadata: Metadata = { title: "Archivprüfung", robots: { index: false, follow: false } };

const date = new Intl.DateTimeFormat("de-DE", { dateStyle: "medium", timeZone: "Europe/Berlin" });

export default async function ArchiveReviewPage() {
  if (!(await requireAdmin()).ok) notFound();
  const db = privateDatabase();
  if (!db) notFound();
  const { data: items, error } = await db.from("firmadeal_public_listing_archive")
    .select("id,title,description,images,updated_at").order("title");
  const ids = (items ?? []).map(item => item.id);
  const [{ data: reviews }, { data: listings }] = ids.length ? await Promise.all([
    db.from("firmadeal_archive_reviews").select("listing_id,owner_id,confirmed_at,listing_version").in("listing_id", ids),
    db.from("listings").select("id,user_id,paid_at,plan_expires_at,type_of_operation").in("id", ids),
  ]) : [{ data: [] }, { data: [] }];
  const status = new Map((reviews ?? []).map(row => [row.listing_id, row]));
  const records = new Map((listings ?? []).map(row => [row.id, row]));
  return <section className="fd-page">
    <header className="fd-page-head"><h1>Archivprüfung</h1>
      <p>{ids.length} frühere Inserate. Quelle ist der ursprüngliche Firmadeal-Bestand vom Mai 2026.</p>
    </header>
    {error ? <p>Das Archiv konnte nicht geladen werden.</p> : items?.map(item => {
      const listing = records.get(item.id);
      const review = status.get(item.id);
      const note = archiveReviewNotes(item.id, item.updated_at);
      const paid = listing?.paid_at && Date.parse(listing.plan_expires_at ?? "") > Date.now();
      const current = review && review.owner_id === listing?.user_id && review.listing_version === item.updated_at &&
        Date.parse(review.confirmed_at) >= Date.now() - 30 * 24 * 60 * 60 * 1000;
      return <details key={item.id} className="fd-card fd-prose" style={{marginBottom: 12}}>
        <summary>{item.title}{current ? " · Bestätigt" : " · Verfügbarkeit offen"}</summary>
        <p><Link href={`/listings/${item.id}`}>Öffentliche Archivansicht</Link> · {item.id}</p>
        <p>{item.images?.length ?? 0} ursprüngliche Fotos · Stand {date.format(new Date(item.updated_at))}</p>
        <p>{listing?.user_id ? "Empfängerkonto zugeordnet" : "Kein Empfängerkonto"}{review ? ` · Bestätigung vom ${date.format(new Date(review.confirmed_at))}` : ""}</p>
        <p>{paid ? `Laufzeit bis ${date.format(new Date(listing!.plan_expires_at!))}` : "Sperrgrund · Keine gültige Zahlung hinterlegt"}
          {!current && " · Aktuelle Bestätigung fehlt"}{!item.description && " · Kein freigegebener öffentlicher Beschreibungstext"}</p>
        <p><Link href={`/konto/archiv/${item.id}`}>Bestätigungslink für das zugeordnete Konto</Link> ·{" "}
          <Link href={`/admin/listings/${item.id}/edit`}>Originaldaten prüfen und bearbeiten</Link></p>
        {note && <details><summary>Original und archivierte Einordnung</summary>
          <p>{item.description ?? item.title}</p><p>{note.summary}</p><p>{note.risk}</p></details>}
        {current && paid && item.description && <ArchiveConfirmation admin id={item.id} stamp={review.confirmed_at}/>}
      </details>;
    })}
  </section>;
}
