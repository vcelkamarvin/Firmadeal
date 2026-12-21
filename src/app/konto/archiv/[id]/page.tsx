import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { ArchiveConfirmation } from "@/components/firmadeal/ArchiveConfirmation";
import { confirmedUser, privateDatabase } from "@/lib/firmadeal-db";
import { uuid } from "@/lib/firmadeal-input";

export const metadata: Metadata = { title: "Verfügbarkeit bestätigen", robots: { index: false, follow: false } };

export default async function ArchiveOwnerPage({ params }: { params: Promise<{id: string}> }) {
  const { id } = await params;
  if (!uuid.test(id)) notFound();
  const user = await confirmedUser();
  if (!user) redirect(`/login?redirect=${encodeURIComponent(`/konto/archiv/${id}`)}`);
  const db = privateDatabase();
  if (!db) notFound();
  const { data: owned } = await db.from("listings").select("id").eq("id", id).eq("user_id", user.id).maybeSingle();
  if (!owned) notFound();
  const { data: item } = await db.from("firmadeal_public_listing_archive")
    .select("id,title,region,updated_at").eq("id", id).maybeSingle();
  if (!item) notFound();
  return <main className="fd-page">
    <Link href="/konto">Mein Konto</Link>
    <header className="fd-page-head"><h1>Verfügbarkeit bestätigen</h1></header>
    <section className="fd-card fd-prose">
      <h2>{item.title}</h2>
      {item.region && <p>{item.region}</p>}
      <p><Link href={`/listings/${id}`}>Archivansicht mit Text und Fotos öffnen</Link></p>
      <p>Firmadeal prüft die Angaben, bevor das Inserat mit Nachrichtenfunktion wieder öffentlich erscheint.</p>
      <ArchiveConfirmation id={id} stamp={item.updated_at}/>
    </section>
  </main>;
}
