import { privateDatabase } from "@/lib/firmadeal-db";
import type { OperationType,WizardData } from "@/lib/types";
import { listingPhotos } from "@/lib/firmadeal-photos";


type Draft = {
  id:string;images:string[]|null;draft_key:string|null;title:string;description:string|null;category:string;country:"DE"|"AT"|"CH";
  region:string|null;city:string|null;company_name:string|null;type_of_operation:OperationType;
  asking_price:number|null;asking_price_note:string|null;operating_summary:string|null;contact_email:string|null;phone:string|null;price_confidential:boolean;revenue_range:string|null;employees_range:string|null;
  is_example:boolean|null;plan_expires_at:string|null;
  seller_revision:string;seller_photos_pending:boolean;checkout_session_id:string|null;analysis_sections:string[];
  business_model:string|null;business_model_chips:string[]|null;competition_chips:string[]|null;assets_checklist:string[]|null;
  reason_for_sale:string|null;status_business:WizardData["status_business"]|null;founded_year:number|null;
  ebitda:number|null;annual_revenue:number|null;employees:number|null;ebitda_range:string|null;visibility:"private"|"public";successor_id:string|null;paid_at:string|null;status:string;
};

export async function getSellerDraft(id:string,userId:string) {
  const db = privateDatabase();
  if (!db) return null;
  const {data} = await db.from("listings")
    .select("id,images,draft_key,title,description,category,country,region,city,company_name,type_of_operation,asking_price,asking_price_note,operating_summary,contact_email,phone,price_confidential,revenue_range,employees_range,ebitda,annual_revenue,employees,ebitda_range,seller_revision,seller_photos_pending,checkout_session_id,analysis_sections,business_model,business_model_chips,competition_chips,assets_checklist,reason_for_sale,status_business,founded_year,visibility,successor_id,paid_at,status,is_example,plan_expires_at")
    .eq("id",id).eq("user_id",userId).maybeSingle();
  return data as Draft | null;
}

export function canEditPaidListing(record:{paid_at:string|null;plan_expires_at:string|null;is_example:boolean|null;status:string}) {
  return Boolean(record.paid_at && !record.is_example && ["active","draft"].includes(record.status) &&
    record.plan_expires_at && Date.parse(record.plan_expires_at)>Date.now());
}

export type SellerSession = {
  id:string;paidEdit:boolean;draftKey:string|null;visibility:"private"|"public";successor:string;
  revision:string; photos:string[]; photosPending:boolean; analysisSections:string[]; data:Partial<WizardData>;
};

export function sellerSession(record:Draft):SellerSession {
  return {
    id:record.id,paidEdit:canEditPaidListing(record),draftKey:record.draft_key,visibility:record.visibility,successor:record.successor_id ?? "",
    revision:record.seller_revision,photos:listingPhotos(record.images),photosPending:record.seller_photos_pending,analysisSections:record.analysis_sections ?? [],
    data:{
      title:record.title,description:record.description ?? "",category:record.category,country:record.country,
      region:record.region ?? "",city:record.city ?? "",company_name:record.company_name ?? "",type_of_operation:record.type_of_operation,
      asking_price:record.asking_price?.toString() ?? "",price_confidential:record.price_confidential,
      asking_price_note:record.asking_price_note ?? "",operating_summary:record.operating_summary ?? "",
      contact_email:record.contact_email ?? "",phone:record.phone ?? "",
      business_model:record.business_model ?? "",business_model_chips:record.business_model_chips ?? [],
      competition_chips:record.competition_chips ?? [],assets_checklist:record.assets_checklist ?? [],
      reason_for_sale:record.reason_for_sale ?? "",status_business:record.status_business ?? "",founded_year:record.founded_year?.toString() ?? "",
      ebitda:record.ebitda?.toString() ?? "",annual_revenue:record.annual_revenue?.toString() ?? "",employees:record.employees?.toString() ?? "",
      revenue_range:record.revenue_range ?? "",employees_range:record.employees_range ?? "",ebitda_range:record.ebitda_range ?? "",
    },
  };
}
