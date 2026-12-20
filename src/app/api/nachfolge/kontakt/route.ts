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
  return NextResponse.json(error ? {error:"storage"} : id ? {id} : {error:"unavailable"}, {status:error ? 503 : id ? 200 : 403});
}
