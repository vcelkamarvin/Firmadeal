import { permanentRedirect } from "next/navigation";
import { filters, searchHref, type Query } from "@/lib/firmadeal-catalog";

export default async function Page({searchParams}: {searchParams:Promise<Query>}) {
  const {page, ...rest} = filters(await searchParams);
  permanentRedirect(searchHref("/listings", {...rest,aktuell:"",archivseite:page>1 ? page : undefined}) + "#fruehere-inserate");
}
