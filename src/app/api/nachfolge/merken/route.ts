import { NextResponse } from "next/server";
import { confirmedUser, privateDatabase } from "@/lib/firmadeal-db";
import { getBusiness } from "@/lib/firmadeal-catalog";
import { uuid } from "@/lib/firmadeal-input";

export async function POST(request: Request) {
  const user = await confirmedUser();
  if (!user) return NextResponse.json({error:"auth"}, {status:401});
  const db = privateDatabase();
  if (!db) return NextResponse.json({error:"storage"}, {status:503});
  const data = await request.json().catch(() => null);
  if (typeof data?.id !== "string" || !uuid.test(data.id)) return NextResponse.json({error:"invalid"}, {status:400});
  if (data.remove !== true && !await getBusiness(data.id)) return NextResponse.json({error:"missing"}, {status:404});
  const {error} = data.remove === true
    ? await db.from("firmadeal_favourites").delete().eq("listing_id",data.id).eq("user_id",user.id)
    : await db.from("firmadeal_favourites").upsert({listing_id:data.id,user_id:user.id},{onConflict:"user_id,listing_id",ignoreDuplicates:true});
  return NextResponse.json(error ? {error:"storage"} : {ok:true}, {status:error ? 503 : 200});
}
