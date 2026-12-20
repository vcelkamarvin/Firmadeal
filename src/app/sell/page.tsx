import { notFound,redirect } from "next/navigation";
import { confirmedUser } from "@/lib/firmadeal-db";
import { uuid } from "@/lib/firmadeal-input";
import { getSellerDraft,sellerSession } from "@/lib/firmadeal-seller";
import SellerWizard from "./SellerWizard";

export default async function Page({searchParams}: {searchParams:Promise<{entwurf?:string}>}) {
  const {entwurf} = await searchParams;
  const user = await confirmedUser();
  if (!entwurf) return <SellerWizard signedIn={Boolean(user)}/>;
  if (typeof entwurf !== "string" || !uuid.test(entwurf)) notFound();
  if (!user) redirect(`/login?redirect=${encodeURIComponent(`/sell?entwurf=${entwurf}`)}`);
  const listing = await getSellerDraft(entwurf,user.id);
  if (!listing) notFound();
  if (listing.paid_at || listing.status==="active") redirect(`/einreichen/${listing.id}`);
  return <SellerWizard key={listing.id} initial={sellerSession(listing)} signedIn/>;
}
