import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";
import { privateDatabase } from "@/lib/firmadeal-db";
import { uuid } from "@/lib/firmadeal-input";
import { successorCutoff } from "@/lib/firmadeal-catalog";

export async function POST(request:Request) {
  const admin = await requireAdmin();
  if (!admin.ok) return NextResponse.json({error:"Kein Zugriff."},{status:admin.status});
  const db = privateDatabase();
  if (!db) return NextResponse.json({error:"Vorübergehend nicht verfügbar."},{status:503});
  const body = await request.json().catch(() => null);
  const {id,revision,decision} = body ?? {};
  if (typeof id !== "string" || !uuid.test(id) || typeof revision !== "string" || !uuid.test(revision)
      || (decision !== "approve" && decision !== "reject")) {
    return NextResponse.json({error:"Ungültige Entscheidung."},{status:400});
  }

  const {data,error} = await db.from("firmadeal_successors")
    .update(decision === "approve" ? {visibility:"public",published_at:new Date().toISOString()}
      : {visibility:"rejected",published_at:null})
    .eq("id",id).eq("review_revision",revision).eq("visibility","pending")
    .gt("confirmed_at",successorCutoff()).select("id").maybeSingle();
  if (error) return NextResponse.json({error:"Entscheidung konnte nicht gespeichert werden."},{status:503});
  if (!data) return NextResponse.json({error:"Das Gesuch ist nicht mehr aktuell."},{status:409});
  return NextResponse.json({ok:true});
}
