import { privateDatabase } from "@/lib/firmadeal-db";
import type { OperationType,WizardData } from "@/lib/types";


type Draft = {
  id:string;images:string[]|null;draft_key:string|null;title:string;description:string|null;category:string;country:"DE"|"AT"|"CH";
  region:string|null;city:string|null;company_name:string|null;type_of_operation:OperationType;
  asking_price:number|null;price_confidential:boolean;revenue_range:string|null;employees_range:string|null;
  ebitda_range:string|null;visibility:"private"|"public";successor_id:string|null;paid_at:string|null;status:string;
};

export async function getSellerDraft(id:string,userId:string) {
  const db = privateDatabase();
  if (!db) return null;
  const {data} = await db.from("listings")
    .select("id,images,draft_key,title,description,category,country,region,city,company_name,type_of_operation,asking_price,price_confidential,revenue_range,employees_range,ebitda_range,visibility,successor_id,paid_at,status")
    .eq("id",id).eq("user_id",userId).maybeSingle();
  return data as Draft | null;
}

export type SellerSession = {
  id:string;draftKey:string|null;visibility:"private"|"public";successor:string;
  data:Partial<WizardData>;
};

export function sellerSession(record:Draft):SellerSession {
  return {
    id:record.id,draftKey:record.draft_key,visibility:record.visibility,successor:record.successor_id ?? "",
    data:{
      title:record.title,description:record.description ?? "",category:record.category,country:record.country,
      region:record.region ?? "",city:record.city ?? "",company_name:record.company_name ?? "",type_of_operation:record.type_of_operation,
      asking_price:record.asking_price?.toString() ?? "",price_confidential:record.price_confidential,
      revenue_range:record.revenue_range ?? "",employees_range:record.employees_range ?? "",ebitda_range:record.ebitda_range ?? "",
    },
  };
}
