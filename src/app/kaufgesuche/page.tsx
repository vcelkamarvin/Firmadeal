import type { Metadata } from "next";
import { Market } from "@/components/firmadeal/Market";
import { filters, type Query } from "@/lib/firmadeal-catalog";

export const dynamic = "force-dynamic";
export async function generateMetadata({ searchParams }: {searchParams: Promise<Query>}): Promise<Metadata> {
  const f = filters(await searchParams);
  return {
    title: "Nachfolger für Ihre Firma finden",
    description: "Sehen Sie öffentliche Kaufgesuche von Menschen, die einen Betrieb übernehmen, führen oder sich beteiligen möchten.",
    alternates: { canonical: "/kaufgesuche" },
    robots: { index: process.env.VERCEL_ENV !== "preview" && !f.q && !f.sector && !f.region && !f.role && !f.max && f.page === 1, follow: true },
  };
}

export default async function Page({ searchParams }: {searchParams: Promise<Query>}) {
  return <Market mode="successors" query={await searchParams}/>;
}
