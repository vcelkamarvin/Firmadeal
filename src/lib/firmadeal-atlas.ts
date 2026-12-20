import {previewOffers} from "@/lib/firmadeal-preview-offers";
import {usePreviewSuccessors} from "@/lib/firmadeal-preview-successors";
import rows from "@/data/firmadeal/atlas.json";
import micro from "@/data/firmadeal/kleinstbetriebe-2024.json";
import units from "@/data/firmadeal/unternehmensregister-2024.json";
import { publicDatabase } from "@/lib/firmadeal-db";

export type AtlasRegion = {
  id:string; name:string; path:string; transfers:number; rate:number;
  businesses:number|null; archive?:number|null; successors:number|null; units:number|null; microShare:number; median:number|null; priced:number;
};

export async function getAtlasRegions():Promise<AtlasRegion[]> {
  const db = publicDatabase();
  const [{data},{data:archives}] = db ? await Promise.all([
    db.rpc("firmadeal_atlas"),db.from("firmadeal_public_listing_archive").select("region").eq("country","DE"),
  ]) : [{data:null},{data:null}];
  const archiveTotals = new Map<string,number>();
  for (const {region} of archives ?? []) if (region) archiveTotals.set(region,(archiveTotals.get(region) ?? 0)+1);
  type Stats = {region:string;businesses:number;successors:number;median:number|null;priced:number};
  const totals = new Map((data as Stats[] | null ?? []).map(row=>[row.region,row]));
  return rows.map(row=>{
    const key = row.id as keyof typeof units;
    const reported = totals.get(row.name);
    return {...row,units:units[key],microShare:micro[key]/units[key]*100,
      businesses:usePreviewSuccessors ? previewOffers.filter(item=>item.region===row.name).length : reported?.businesses ?? null,archive:archives ? archiveTotals.get(row.name) ?? 0 : null,successors:reported?.successors ?? null,
      median:reported?.median ?? null,priced:reported?.priced ?? 0};
  });
}
