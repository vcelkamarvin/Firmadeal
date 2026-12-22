import { requireAdmin } from "@/lib/adminAuth";
import { publicDatabase } from "@/lib/firmadeal-db";
import { notFound } from "next/navigation";
import Link from "next/link";

export const dynamic = "force-dynamic";
const markets:Record<string,string> = {DE:"Deutschland",AT:"Österreich",CH:"Schweiz",US:"USA"};

export default async function Markets({searchParams}:{searchParams:Promise<{country?:string}>}) {
  if(process.env.FIRMADEAL_MARKET_SWITCH !== "1" || !(await requireAdmin()).ok) notFound();
  const {country} = await searchParams;
  const keys=country && Object.hasOwn(markets,country)?[country]:Object.keys(markets);
  const db=publicDatabase();
  const rows=await Promise.all(keys.map(async code=>{
    if(code==="US" || !db) return {code,count:null};
    const {count,error}=await db.from("firmadeal_public_listings").select("id",{count:"exact",head:true}).eq("country",code);
    return {code,count:error?null:count};
  }));
  return <section><h1>Marktplätze</h1>
    <div style={{display:"flex",gap:18,flexWrap:"wrap",paddingBlock:20}}>
    <Link href="/admin/markets">Alle</Link>
    {Object.entries(markets).map(([k,v])=><Link key={k} href={"/admin/markets?country="+k}>{v}</Link>)}</div>
    {rows.map(({code,count})=><p key={code}>{markets[code]} · {code==="US"?<a href="https://dealovr.vercel.app/admin">Dealovr · separate Anmeldung · Vorschau ohne Live-Daten</a>:count===null?"Keine Daten":count+" öffentliche Inserate"}</p>)}
    {keys.length>1&&rows.filter(x=>x.code!=="US").every(x=>x.count!==null)&&<p>Gesamt DACH · {rows.reduce((n,r)=>n+(r.count||0),0)} öffentliche Inserate</p>}
  </section>;
}
