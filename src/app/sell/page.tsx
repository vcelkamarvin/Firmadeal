import { notFound,redirect } from "next/navigation";
import { confirmedUser } from "@/lib/firmadeal-db";
import { budget,filters,getSuccessor,listSuccessors,successorTitle } from "@/lib/firmadeal-catalog";
import { uuid } from "@/lib/firmadeal-input";
import { canEditPaidListing,getSellerDraft,sellerSession } from "@/lib/firmadeal-seller";
import SellerWizard from "./SellerWizard";

export default async function Page({searchParams}: {searchParams:Promise<{entwurf?:string;nachfolger?:string;schritt?:string}>}) {
  const {entwurf,nachfolger,schritt} = await searchParams;
  const user = await confirmedUser();
  if (!entwurf) {
    const [successor,{rows}] = await Promise.all([
      typeof nachfolger === "string" && uuid.test(nachfolger) ? getSuccessor(nachfolger) : null,
      listSuccessors(filters({}), 48),
    ]);
    const buyers = rows.map(item=>({id:item.id,title:successorTitle(item),sector:item.sector,region:item.region,budget:budget(item)}));
    return <SellerWizard signedIn={Boolean(user)} buyers={buyers}
      prefill={successor ? {successor:successor.id,sector:successor.sector,region:successor.region} : undefined}/>;
  }
  if (typeof entwurf !== "string" || !uuid.test(entwurf)) notFound();
  const step = schritt === "2" || schritt === "3" ? `&schritt=${schritt}` : "";
  if (!user) redirect(`/login?redirect=${encodeURIComponent(`/sell?entwurf=${entwurf}${step}`)}`);
  const listing = await getSellerDraft(entwurf,user.id);
  if (!listing) notFound();
  if ((listing.paid_at || listing.status==="active") && !canEditPaidListing(listing)) redirect(`/einreichen/${listing.id}`);
  return <SellerWizard key={listing.id} initial={sellerSession(listing)} signedIn/>;
}
