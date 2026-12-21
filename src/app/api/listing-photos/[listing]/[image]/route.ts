import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/adminAuth";
import { confirmedUser,privateDatabase,publicDatabase } from "@/lib/firmadeal-db";
import { uuid } from "@/lib/firmadeal-input";
import { sellerPhotoBucket,sellerPhotoUrl } from "@/lib/seller-media";

export async function GET(_request:Request,{params}: {params:Promise<{listing:string;image:string}>}) {
  const {listing,image} = await params;
  if (!uuid.test(listing) || !uuid.test(image)) notFound();
  const db = privateDatabase();
  const publicDb = publicDatabase();
  if (!db || !publicDb) notFound();
  const src = sellerPhotoUrl(listing,image);
  const {data:published} = await publicDb.from("firmadeal_public_listings").select("id").eq("id",listing).contains("images",[src]).maybeSingle();
  if (!published) {
    const user = await confirmedUser();
    if (!user) notFound();
    const {data:row} = await db.from("listings").select("user_id").eq("id",listing).contains("images",[src]).maybeSingle();
    if (!row || (row.user_id !== user.id && !(await requireAdmin()).ok)) notFound();
  }
  const {data,error} = await db.storage.from(sellerPhotoBucket).download(`${listing}/${image}.webp`);
  if (!data || error) notFound();
  return new Response(data,{headers:{"Cache-Control":"private, no-store","Content-Type":"image/webp","X-Content-Type-Options":"nosniff"}});
}
