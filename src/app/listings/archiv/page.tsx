import type { Metadata } from "next";
import { Market } from "@/components/firmadeal/Market";
import type { Query } from "@/lib/firmadeal-catalog";

export const dynamic = "force-dynamic";
export const metadata:Metadata = {
  title:"Frühere Unternehmensinserate",
  description:"Originale Angebote aus dem Firmadeal-Archiv nach Branche und Region ansehen.",
  alternates:{canonical:"/listings/archiv"},
  robots:{index:false,follow:true},
};

export default async function Page({searchParams}: {searchParams:Promise<Query>}) {
  return <Market mode="businesses" archive query={await searchParams}/>;
}
