import { NextResponse } from "next/server";
import { confirmedUser, privateDatabase } from "@/lib/firmadeal-db";
import { filters } from "@/lib/firmadeal-catalog";
import { safeReturn } from "@/lib/firmadeal-input";

export async function POST(request: Request) {
  const user = await confirmedUser();
  const db = privateDatabase();
  if (!user) return NextResponse.json({error:"auth"}, {status:401});
  if (!db) return NextResponse.json({error:"storage"}, {status:503});
  const data = await request.json().catch(() => null);
  const href = safeReturn(typeof data?.href === "string" ? data.href : "", "/listings");
  const url = new URL(href,"https://www.firmadeal.de");
  const frequency = data?.frequency;
  if (url.pathname !== "/listings" || (frequency !== undefined && !["off","daily","weekly"].includes(frequency))) {
    return NextResponse.json({error:"invalid"}, {status:400});
  }
  const {error} = await db.from("firmadeal_searches").upsert({
    user_id:user.id,filters:{...filters(Object.fromEntries(url.searchParams)),page:1},
    ...(frequency === undefined ? {} : {alert_frequency:frequency}),
  },{onConflict:"user_id,filters",ignoreDuplicates:frequency === undefined});
  return NextResponse.json(error ? {error:"storage"} : {ok:true}, {status:error ? 503 : 200});
}

export async function PATCH(request:Request) {
  const user = await confirmedUser();
  const db = privateDatabase();
  if (!user) return NextResponse.json({error:"auth"}, {status:401});
  if (!db) return NextResponse.json({error:"storage"}, {status:503});
  const data = await request.json().catch(() => null);
  const href = safeReturn(typeof data?.href === "string" ? data.href : "", "/listings");
  const url = new URL(href,"https://www.firmadeal.de");
  if (url.pathname !== "/listings" || !["off","daily","weekly"].includes(data?.frequency)) return NextResponse.json({error:"invalid"}, {status:400});
  const safeFilters = {...filters(Object.fromEntries(url.searchParams)),page:1};
  const {data:updated,error} = await db.from("firmadeal_searches").update({alert_frequency:data.frequency})
    .eq("user_id",user.id).filter("filters","eq",JSON.stringify(safeFilters)).select("user_id").maybeSingle();
  return NextResponse.json(error ? {error:"storage"} : updated ? {ok:true} : {error:"missing"},
    {status:error ? 503 : updated ? 200 : 404});
}
