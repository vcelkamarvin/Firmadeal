import { NextResponse } from "next/server";
import { privateDatabase } from "@/lib/firmadeal-db";
import { uuid } from "@/lib/firmadeal-input";

export async function POST(request:Request) {
  // The client uses explicit opt-in, omits cookies and sends no referrer.
  let origin:URL;
  try {origin=new URL(request.headers.get("origin") ?? "");}
  catch {return new NextResponse(null,{status:403});}
  const host=request.headers.get("host") ?? new URL(request.url).host;
  const fetchSite=request.headers.get("sec-fetch-site");
  if (origin.host!==host || (fetchSite && fetchSite!=="same-origin") ||
      (origin.protocol!=="https:" && !["localhost","127.0.0.1","[::1]"].includes(origin.hostname)))
    return new NextResponse(null,{status:403});
  const body=await request.text();
  if (body.length>256) return new NextResponse(null,{status:400});
  let value:unknown;
  try {value=JSON.parse(body);} catch {return new NextResponse(null,{status:400});}
  if (!value || typeof value!=="object" || Array.isArray(value)) return new NextResponse(null,{status:400});
  const data=value as Record<string,unknown>;
  if (Object.keys(data).sort().join(",")!=="consent,event,token" || data.consent!==true ||
    !["started","completed"].includes(String(data.event)) || typeof data.token!=="string" || !uuid.test(data.token))
    return new NextResponse(null,{status:400});
  const db=privateDatabase();
  if (!db) return new NextResponse(null,{status:503});
  const {error}=await db.from("firmadeal_seller_funnel").upsert({token:data.token,event:data.event},
    {onConflict:"token",ignoreDuplicates:true});
  return new NextResponse(null,{status:error?503:204});
}
