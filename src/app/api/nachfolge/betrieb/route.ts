import { NextResponse } from "next/server";
import { confirmedUser,privateDatabase } from "@/lib/firmadeal-db";
import { uuid } from "@/lib/firmadeal-input";

export async function POST(request:Request) {
  const user = await confirmedUser();
  if (!user) return NextResponse.json({error:"auth"},{status:401});
  const db = privateDatabase();
  if (!db) return NextResponse.json({error:"storage"},{status:503});
  const {id} = await request.json().catch(() => ({}));
  if (typeof id !== "string" || !uuid.test(id)) return NextResponse.json({error:"invalid"},{status:400});
  const {data,error} = await db.from("listings").update({visibility:"private",approved_at:null}).eq("id",id).eq("user_id",user.id).select("id").maybeSingle();
  return NextResponse.json(error ? {error:"storage"} : data ? {ok:true} : {error:"missing"},{status:error ? 503 : data ? 200 : 404});
}
