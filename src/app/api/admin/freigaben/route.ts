import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";
import { privateDatabase } from "@/lib/firmadeal-db";
import { uuid } from "@/lib/firmadeal-input";

export async function POST(request:Request) {
  const admin = await requireAdmin();
  if (!admin.ok) return NextResponse.json({error:"Kein Zugriff."},{status:admin.status});
  const db = privateDatabase();
  if (!db) return NextResponse.json({error:"Vorübergehend nicht verfügbar."},{status:503});
  const {id} = await request.json().catch(() => ({}));
  if (typeof id !== "string" || !uuid.test(id)) return NextResponse.json({error:"Ungültiges Inserat."},{status:400});
  const {data,error} = await db.from("listings").update({status:"active",approved_at:new Date().toISOString()})
    .eq("id",id).eq("visibility","public").not("paid_at","is",null).not("is_example","is",true).is("approved_at",null)
    .gt("plan_expires_at",new Date().toISOString()).select("id").maybeSingle();
  return NextResponse.json(error ? {error:"storage"} : data ? {ok:true} : {error:"unavailable"},
    {status:error ? 503 : data ? 200 : 409});
}
