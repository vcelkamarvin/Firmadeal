import type { Metadata } from "next";
import { Market } from "@/components/firmadeal/Market";
import { filters, type Query } from "@/lib/firmadeal-catalog";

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
  return <Market mode="businesses" query={await searchParams}/>;
}
