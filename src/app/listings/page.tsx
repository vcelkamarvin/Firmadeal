import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Market } from "@/components/firmadeal/Market";
import { filters, listBusinesses, searchHref, type Query } from "@/lib/firmadeal-catalog";

export const dynamic = "force-dynamic";
export async function generateMetadata({searchParams}: {searchParams: Promise<Query>}): Promise<Metadata> {
  const f = filters(await searchParams);
  return {
    title: "Unternehmen zur Übernahme finden",
    description: "Freigegebene Unternehmensangebote in Deutschland, Österreich und der Schweiz nach Branche und Region durchsuchen.",
    alternates: { canonical: "/listings" },
    robots: { index: !f.q && !f.sector && !f.region && !f.max && !f.sort && f.page === 1, follow: true },
  };
}

export default async function Page({searchParams}: {searchParams: Promise<Query>}) {
  const query = await searchParams;
  if (query.aktuell !== "1") {
    const current = await listBusinesses(filters({}),1);
    if (!current.error && !current.count) redirect(searchHref("/listings/archiv",filters(query)));
  }
  return <Market mode="businesses" query={query}/>;
}
