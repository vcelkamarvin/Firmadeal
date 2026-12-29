import { NextResponse } from "next/server";
import { confirmedUser, privateDatabase } from "@/lib/firmadeal-db";
import { boundedText, optionalInt } from "@/lib/firmadeal-input";
import { professions, regions, roles, sectors } from "@/lib/firmadeal-taxonomy";

export async function GET() {
  const user = await confirmedUser();
  if (!user) return NextResponse.json({error:"auth"}, {status:401});
  const db = privateDatabase();
  if (!db) return NextResponse.json({error:"storage"}, {status:503});
  const { data, error } = await db.from("firmadeal_successors")
    .select("id,role,sector,region,profession,years,months,budget_min,budget_max,currency,private_note,visibility")
    .eq("user_id",user.id).maybeSingle();
  return NextResponse.json(error ? {error:"storage"} : {profile:data}, {status:error ? 503 : 200});
}

export async function POST(request: Request) {
  const user = await confirmedUser();
  if (!user) return NextResponse.json({error:"auth"}, {status:401});
  const db = privateDatabase();
  if (!db) return NextResponse.json({error:"storage"}, {status:503});
  const data = await request.json().catch(() => null);
  const role = boundedText(data?.role,20);
  const sector = boundedText(data?.sector,80);
  const region = boundedText(data?.region,80);
  const profession = boundedText(data?.profession,80);
  const min = optionalInt(data?.budget_min,1_000_000_000);
  const max = optionalInt(data?.budget_max,1_000_000_000);
  if (!Object.hasOwn(roles,role) || !sectors.includes(sector) || !regions.includes(region)
      || !professions.includes(profession) || (min !== null && max !== null && min > max)) {
    return NextResponse.json({error:"invalid"}, {status:400});
  }
  const submitForReview = data.visibility === "public";
  if ((submitForReview && data.consent !== true) || (!submitForReview && data.visibility !== "private")) {
    return NextResponse.json({error:"consent"}, {status:400});
  }
  const time = new Date().toISOString();
  const {data: profile,error} = await db.from("firmadeal_successors").upsert({
    user_id:user.id,role,sector,region,profession,visibility:submitForReview ? "pending" : "private",
    years:optionalInt(data.years,80,0),months:optionalInt(data.months,120),
    budget_min:min,budget_max:max,currency:region === "Schweiz" ? "CHF" : "EUR",
    private_note:boundedText(data.private_note,2000),confirmed_at:time,published_at:null,
  },{onConflict:"user_id"}).select("id,visibility").single();
  return NextResponse.json(error ? {error:"storage"} : {profile}, {status:error ? 503 : 200});
}

export async function DELETE() {
  const user = await confirmedUser();
  if (!user) return NextResponse.json({error:"auth"}, {status:401});
  const db = privateDatabase();
  if (!db) return NextResponse.json({error:"storage"}, {status:503});
  const {error} = await db.from("firmadeal_successors").update({visibility:"private",published_at:null}).eq("user_id",user.id);
  return NextResponse.json(error ? {error:"storage"} : {ok:true}, {status:error ? 503 : 200});
}
