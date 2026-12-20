import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { usePreviewSuccessors } from "@/lib/firmadeal-preview-successors";
import { Market } from "@/components/firmadeal/Market";
import {filters,searchHref,type Query} from "@/lib/firmadeal-catalog";

export const dynamic = "force-dynamic";
export const metadata:Metadata = {
  title:"Frühere Unternehmensinserate",
  description:"Originale Angebote aus dem Firmadeal-Archiv nach Branche und Region ansehen.",
  alternates:{canonical:"/listings/archiv"},
  robots:{index:false,follow:true},
};

export default async function Page({searchParams}: {searchParams:Promise<Query>}) {
  const query = await searchParams;
  if (usePreviewSuccessors) redirect(searchHref("https://www.firmadeal.de/listings/archiv",filters(query)));
  return <Market mode="businesses" archive query={query}/>;
}
