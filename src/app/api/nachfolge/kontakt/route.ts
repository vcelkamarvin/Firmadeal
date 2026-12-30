import { notifyThread } from "@/lib/firmadeal-thread-mail";
import { confirmedReceipt } from "@/lib/firmadeal-capi";
import { NextResponse } from "next/server";
import { confirmedUser, privateDatabase } from "@/lib/firmadeal-db";
import { boundedText, uuid } from "@/lib/firmadeal-input";

export async function POST(request: Request) {
  const user = await confirmedUser();
  if (!user) return NextResponse.json({error:"auth"}, {status:401});
  const db = privateDatabase();
  if (!db) return NextResponse.json({error:"storage"}, {status:503});
  const data = await request.json().catch(() => null);
  const listing = boundedText(data?.listing,36);
  const successor = boundedText(data?.successor,36) || null;
  const body = boundedText(data?.body,2000);
  if (!uuid.test(listing) || (successor && !uuid.test(successor)) || body.length < 10) {
    return NextResponse.json({error:"invalid"}, {status:400});
  }
  const {data: id,error} = await db.rpc("firmadeal_contact",{
    p_actor:user.id,p_listing:listing,p_successor:successor,p_body:body,
  });
  if (error || !id) return NextResponse.json({error:error ? "storage" : "unavailable"}, {status:error ? 503 : 403});
  notifyThread(db,id,user.id);
  const receipt = successor ? await confirmedReceipt(request,"kaufgesuche",successor,id,async()=>{
    const row = await db.from("firmadeal_threads").select("created_at,initiator_id").eq("id",id).abortSignal(AbortSignal.timeout(800)).maybeSingle();
    if (!row.data) return;
    return row.data.initiator_id === user.id ? row.data.created_at : "existing";
  }) : undefined;
  return NextResponse.json({id,receipt});
}
