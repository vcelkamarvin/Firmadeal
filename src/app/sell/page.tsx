import { notFound,redirect } from "next/navigation";
import { buyerExamples } from "@/data/firmadeal/buyer-examples";
import { confirmedUser } from "@/lib/firmadeal-db";
import { budget,filters,getSuccessor,listBusinesses,listSuccessors,successorTitle } from "@/lib/firmadeal-catalog";
import { localSellerReview } from "@/lib/firmadeal-local-review";
import { uuid } from "@/lib/firmadeal-input";
import { canEditPaidListing,getSellerDraft,sellerSession } from "@/lib/firmadeal-seller";
import SellerWizard from "./SellerWizard";

export default async function Page({searchParams}: {searchParams:Promise<{entwurf?:string;nachfolger?:string;beispiel?:string;schritt?:string}>}) {
  const {entwurf,nachfolger,beispiel,schritt} = await searchParams;
  const review = localSellerReview();
  const user = await confirmedUser();
  if (!entwurf) {
    const example = typeof beispiel === "string" ? buyerExamples.find(item=>item.id===beispiel) : undefined;
    const [successor,{rows},published] = await Promise.all([
      !example && typeof nachfolger === "string" && uuid.test(nachfolger) ? getSuccessor(nachfolger) : null,
      listSuccessors(filters({}), 48),
      listBusinesses(filters({}),1),
    ]);
    const buyers = rows.map(item=>({id:item.id,title:successorTitle(item),sector:item.sector,region:item.region,budget:budget(item)}));
    const prefill = example ? {exampleId:example.id,sector:example.sector,region:example.region}
      : successor ? {successor:successor.id,sector:successor.sector,region:successor.region} : undefined;
    return <SellerWizard key={example?.id ?? successor?.id ?? "seller"} signedIn={Boolean(user)} buyers={buyers}
      prefill={prefill} exampleTitle={example?.title} review={review} publishedOffers={published.error ? null : published.count}/>;
  }
  if (typeof entwurf !== "string" || !uuid.test(entwurf)) notFound();
  const step = schritt === "2" || schritt === "3" ? `&schritt=${schritt}` : "";
  if (!user) redirect(`/login?redirect=${encodeURIComponent(`/sell?entwurf=${entwurf}${step}`)}`);
  const listing = await getSellerDraft(entwurf,user.id);
  if (!listing) notFound();
  if ((listing.paid_at || listing.status==="active") && !canEditPaidListing(listing)) redirect(`/einreichen/${listing.id}`);
  return <SellerWizard key={listing.id} initial={sellerSession(listing)} review={review} signedIn/>;
}
