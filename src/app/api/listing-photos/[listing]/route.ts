import { NextResponse } from "next/server";
import sharp from "sharp";
import { confirmedUser,privateDatabase } from "@/lib/firmadeal-db";
import { canEditPaidListing } from "@/lib/firmadeal-seller";
import { listingPhotos } from "@/lib/firmadeal-photos";
import { uuid } from "@/lib/firmadeal-input";
import { sellerPhotoBucket,sellerPhotoId,sellerPhotoInputLimit,sellerPhotoLimit,sellerPhotoUrl } from "@/lib/seller-media";

export const runtime = "nodejs";
const stale = 48*60*60*1000;
type Context = { params:Promise<{listing:string}> };
const bad = (error:string,status:number) => NextResponse.json({error},{status});

async function draft(context:Context,revision?:string|null,mode?:unknown) {
  const {listing} = await context.params;
  if (!uuid.test(listing)) return {response:bad("Entwurf nicht gefunden.",404)};
  const user = await confirmedUser();
  if (!user) return {response:bad("Bitte melden Sie sich erneut an.",401)};
  const db = privateDatabase();
  if (!db) return {response:bad("Fotos können gerade nicht gespeichert werden.",503)};
  const {data:row,error} = await db.from("listings").select("id,images,seller_revision,seller_photos_pending,checkout_session_id,status,paid_at,is_example,stripe_subscription_id,plan_expires_at,visibility,approved_at")
    .eq("id",listing).eq("user_id",user.id).maybeSingle();
  if (error) return {response:bad("Der Entwurf konnte nicht geladen werden.",503)};
  if (!row || row.is_example) return {response:bad("Entwurf nicht gefunden.",404)};
  const paidEdit = mode === "paid";
  const editable = paidEdit ? canEditPaidListing(row) && (row.visibility !== "public" || (row.status === "draft" && !row.approved_at))
    : !row.paid_at && row.status !== "active" && !row.stripe_subscription_id;
  if (row.seller_revision !== revision || !row.seller_photos_pending || !editable) {
    return {response:bad("Der Entwurf wurde inzwischen geändert. Öffnen Sie ihn erneut.",409)};
  }
  return {row,db,user,paidEdit,store:db.storage.from(sellerPhotoBucket)};
}

export async function POST(request:Request,context:Context) {
  const url = new URL(request.url);
  const gate = await draft(context,url.searchParams.get("revision"),url.searchParams.get("mode"));
  if (gate.response) return gate.response;
  const image = url.searchParams.get("image");
  if (!image || !uuid.test(image)) return bad("Ungültiges Foto.",400);
  const {row,store} = gate;
  if (!request.body || Number(request.headers.get("content-length")) > sellerPhotoInputLimit) return bad("Das Foto darf höchstens 4 MB groß sein.",413);
  const reader = request.body.getReader();
  const chunks:Uint8Array[] = [];
  let length = 0;
  try {
    for (let result = await reader.read(); !result.done; result = await reader.read()) {
      length += result.value.byteLength;
      if (length > sellerPhotoInputLimit) { void reader.cancel(); return bad("Das Foto darf höchstens 4 MB groß sein.",413); }
      chunks.push(result.value);
    }
  } catch { return bad("Das Foto konnte nicht vollständig gelesen werden.",400); }
  const path = `${row.id}/${image}.webp`;
  const {data:files,error:listError} = await store.list(row.id,{limit:37});
  if (listError) return bad("Der Fotospeicher ist gerade nicht verfügbar.",503);
  if (files.some(file => file.name === `${image}.webp`)) return NextResponse.json({src:sellerPhotoUrl(row.id,image)});
  if (files.length >= 36) return bad("Das Fotolimit für diesen Entwurf ist erreicht. Bitte entfernen Sie ungenutzte Bilder oder versuchen Sie es später erneut.",409);
  let normalized;
  try {
    const source = sharp(Buffer.concat(chunks),{limitInputPixels:48_000_000,failOn:"error"});
    const {format} = await source.metadata();
    if (!format || !["jpeg","png","webp","heif"].includes(format)) return bad("Bitte wählen Sie JPG, PNG, WebP oder ein unterstütztes HEIC-Foto.",415);
    normalized = await source.rotate().resize({width:1920,height:1440,fit:"inside",withoutEnlargement:true}).webp({quality:82}).toBuffer();
  } catch { return bad("Das Foto konnte nicht gelesen werden. Exportieren Sie es als JPG oder PNG und versuchen Sie es erneut.",415); }
  const {error} = await store.upload(path,normalized,{contentType:"image/webp",upsert:false});
  if (error && !(await store.exists(path)).data) return bad("Dieses Foto konnte nicht gespeichert werden. Versuchen Sie es erneut.",503);
  return NextResponse.json({src:sellerPhotoUrl(row.id,image)});
}

export async function PUT(request:Request,context:Context) {
  const payload = await request.json().catch(() => null);
  const gate = await draft(context,payload?.revision,payload?.mode);
  if (gate.response) return gate.response;
  const {row,db,user,paidEdit,store} = gate;
  const existing = new Set(listingPhotos(row.images));
  const incoming:unknown = payload?.images;
  if (!Array.isArray(incoming) || incoming.length > sellerPhotoLimit || new Set(incoming).size !== incoming.length) return bad("Ungültige Fotoliste.",400);
  const {data:files,error:listError} = await store.list(row.id,{limit:200});
  if (listError) return bad("Der Fotospeicher ist gerade nicht verfügbar.",503);
  const uploaded = new Set(files.map(file => file.name));
  for (const src of incoming) {
    if (typeof src !== "string") return bad("Ungültiges Foto.",400);
    if (existing.has(src)) continue;
    const id = sellerPhotoId(src,row.id);
    if (!id || !uploaded.has(`${id}.webp`)) return bad("Ein Foto gehört nicht zu diesem Entwurf.",400);
  }
  const revision = crypto.randomUUID();
  const now = new Date().toISOString();
  const update = db.from("listings").update({images:incoming,seller_revision:revision,seller_photos_pending:false,updated_at:now}).eq("id",row.id)
    .eq("user_id",user.id).eq("seller_revision",row.seller_revision).eq("seller_photos_pending",true).eq("status",row.status)
    .eq("visibility",row.visibility).not("is_example","is",true);
  if (paidEdit) {
    update.eq("paid_at",row.paid_at).gt("plan_expires_at",now);
    if (row.visibility === "public") update.is("approved_at",null);
  } else update.is("paid_at",null);
  const {data:changed,error} = await (row.checkout_session_id ? update.eq("checkout_session_id",row.checkout_session_id)
    : update.is("checkout_session_id",null)).select("id").maybeSingle();
  if (error) return bad("Die Fotos konnten nicht gespeichert werden.",503);
  if (!changed) return bad("Der Entwurf wurde inzwischen geändert. Öffnen Sie ihn erneut.",409);
  const kept = new Set(incoming.map(src => `${sellerPhotoId(src,row.id)}.webp`));
  // Avoid deleting files another request is still staging. Unused uploads can be reclaimed on later saves.
  const old = files.filter(file => !kept.has(file.name) && Date.now()-Date.parse(file.created_at ?? "") > stale);
  if (old.length) await store.remove(old.map(file => `${row.id}/${file.name}`));
  return NextResponse.json({revision});
}
