import { notifyThread } from "@/lib/firmadeal-thread-mail";
import { NextResponse } from "next/server";
import { confirmedUser, privateDatabase } from "@/lib/firmadeal-db";
import { boundedText, uuid } from "@/lib/firmadeal-input";

export async function POST(request: Request) {
  const user = await confirmedUser();
  if (!user) return NextResponse.json({error:"auth"}, {status:401});
  const db = privateDatabase();
  if (!db) return NextResponse.json({error:"storage"}, {status:503});
  const data = await request.json().catch(() => null);
  const thread = boundedText(data?.thread,36);
  const action = boundedText(data?.action,10);
  const body = boundedText(data?.body,2000);
  if (!uuid.test(thread) || !["reply","decline","block"].includes(action) || (action === "reply" && body.length < 10)) {
    return NextResponse.json({error:"invalid"}, {status:400});
  }
  const {data: ok,error} = await db.rpc("firmadeal_reply",{p_actor:user.id,p_thread:thread,p_action:action,p_body:body});
  if (!error && ok && action==="reply") notifyThread(db,thread,user.id,true);
  return NextResponse.json(error ? {error:"storage"} : ok ? {ok} : {error:"unavailable"}, {status:error ? 503 : ok ? 200 : 403});
}
