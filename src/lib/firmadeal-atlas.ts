import rows from "@/data/firmadeal/atlas.json";
import micro from "@/data/firmadeal/kleinstbetriebe-2024.json";
import units from "@/data/firmadeal/unternehmensregister-2024.json";
import { publicDatabase } from "@/lib/firmadeal-db";

export type AtlasRegion = {
  id:string; name:string; path:string; transfers:number; rate:number;
  businesses:number|null; successors:number|null; units:number|null; microShare:number; median:number|null; priced:number;
};

export async function getAtlasRegions():Promise<AtlasRegion[]> {
  const db = publicDatabase();
  const {data} = db ? await db.rpc("firmadeal_atlas") : {data:null};
  type Stats = {region:string;businesses:number;successors:number;median:number|null;priced:number};
  const totals = new Map((data as Stats[] | null ?? []).map(row=>[row.region,row]));
  return rows.map(row=>{
    const key = row.id as keyof typeof units;
    const reported = totals.get(row.name);
    return {...row,units:units[key],microShare:micro[key]/units[key]*100,
      businesses:reported?.businesses ?? null,successors:reported?.successors ?? null,
      median:reported?.median ?? null,priced:reported?.priced ?? 0};
  });
}
