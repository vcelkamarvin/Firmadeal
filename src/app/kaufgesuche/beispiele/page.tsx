import { permanentRedirect } from "next/navigation";
import { filters, searchHref, type Query } from "@/lib/firmadeal-catalog";

export default async function Page({searchParams}: {searchParams:Promise<Query>}) {
  permanentRedirect(searchHref("/kaufgesuche",{...filters(await searchParams),page:1}) + "#beispiele");
}
