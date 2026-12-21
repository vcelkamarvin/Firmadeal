import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";
import { privateDatabase } from "@/lib/firmadeal-db";
import { uuid } from "@/lib/firmadeal-input";

export async function POST(request:Request) {
  const admin = await requireAdmin();
  if (!admin.ok) return NextResponse.json({error:"Kein Zugriff."},{status:admin.status});
  const db = privateDatabase();
  if (!db) return NextResponse.json({error:"Vorübergehend nicht verfügbar."},{status:503});
  const {id,revision,updatedAt} = await request.json().catch(() => ({}));
  if (typeof id !== "string" || !uuid.test(id) || typeof revision !== "string" || !uuid.test(revision) ||
    (updatedAt !== null && (typeof updatedAt !== "string" || !Number.isFinite(Date.parse(updatedAt))))) {
    return NextResponse.json({error:"Laden Sie das Inserat erneut, um die aktuelle Fassung zu prüfen."},{status:400});
  }
  const approval = db.from("listings").update({status:"active",approved_at:new Date().toISOString()})
    .eq("id",id).eq("seller_revision",revision).eq("visibility","public").in("status",["draft","active"]).eq("seller_photos_pending",false).not("paid_at","is",null).not("is_example","is",true).is("approved_at",null)
    .gt("plan_expires_at",new Date().toISOString());
  const {data,error} = await (updatedAt ? approval.eq("updated_at",updatedAt) : approval.is("updated_at",null)).select("id").maybeSingle();
  return NextResponse.json(error ? {error:"Die Freigabe konnte nicht gespeichert werden."} : data ? {ok:true} : {error:"Das Inserat hat sich geändert. Laden Sie die Freigaben neu."},
    {status:error ? 503 : data ? 200 : 409});
}
