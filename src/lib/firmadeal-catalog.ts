import { money } from "@/lib/firmadeal-format";
export { money };
import { publicDatabase } from "@/lib/firmadeal-db";
import { boundedText, optionalInt } from "@/lib/firmadeal-input";

import { roles, regions } from "@/lib/firmadeal-taxonomy";
export * from "@/lib/firmadeal-taxonomy";

export type Query = Record<string, string | string[] | undefined>;
export const first = (value: string | string[] | undefined) => typeof value === "string" ? value : "";

export function filters(query: Query) {
  return {
    q: boundedText(first(query.q), 70).replace(/[%_*\\(),"\x00-\x1f]/g, ""),
    sector: boundedText(first(query.sector), 80),
    region: regions.includes(first(query.region)) ? first(query.region) : "",
    role: Object.hasOwn(roles, first(query.role)) ? first(query.role) as keyof typeof roles : "",
    max: optionalInt(first(query.max), 1_000_000_000),
    sort: first(query.sort) === "price" ? "price" : "",
    page: optionalInt(first(query.page), 100_000) ?? 1,
    aktuell: first(query.aktuell) === "1" ? "1" : "",
  };
}

export type Filters = ReturnType<typeof filters>;
export type Business = {
  id: string; title: string; description: string | null; category: string; region: string | null;
  country: string; type_of_operation: string | null; asking_price: number | null;
  employees_range: string | null; revenue_range: string | null; updated_at: string; images: string[] | null; archived?:boolean;
  analysis_sections?: string[]; asking_price_note?:string|null; operating_summary?:string|null;
};
export type Successor = {
  id: string; role: keyof typeof roles; sector: string; region: string; profession: string;
  years: number | null; months: number | null; budget_min: number | null; budget_max: number | null;
  currency: string; confirmed_at: string;
};

export const pageSize = 12;
const businesses = "id,title,description,category,region,country,type_of_operation,asking_price,employees_range,revenue_range,updated_at,images";
const successors = "id,role,sector,region,profession,years,months,budget_min,budget_max,currency,confirmed_at";

export function budget(s: Pick<Successor,"currency"|"budget_min"|"budget_max">) {
  const format = (n: number) => money(n, s.currency);
  if (s.budget_min && s.budget_max) return `${format(s.budget_min)} bis ${format(s.budget_max)}`;
  if (s.budget_min) return `Ab ${format(s.budget_min)}`;
  if (s.budget_max) return `Bis ${format(s.budget_max)}`;
  return "Noch offen";
}

export function successorBudgetLabel(role: Successor["role"]) {
  return role === "lease" ? "Pacht pro Monat" : role === "investor" ? "Investitionsbetrag" : "Kaufbudget";
}

export function successorTitle(s: Successor) {
  if (s.role === "operator") return `${s.profession} sucht einen Betrieb zur Übernahme`;
  return s.role === "investor" ? `Beteiligung gesucht · ${s.sector}`
    : s.role === "strategic" ? `Zukauf gesucht · ${s.sector}`
    : `Betrieb zur Pacht gesucht · ${s.sector}`;
}

export async function listSuccessors(f: Filters, limit = pageSize) {
  const db = publicDatabase();
  if (!db) return { rows: [] as Successor[], count: 0, error: true };
  let request = db.from("firmadeal_public_successors").select(successors, { count: "exact" });
  if (f.role) request = request.eq("role", f.role);
  if (f.sector) request = request.eq("sector", f.sector);
  if (f.region) request = request.eq("region", f.region);
  if (f.max && f.region && f.role && f.role !== "lease") {
    request = request.eq("currency", f.region === "Schweiz" ? "CHF" : "EUR").lte("budget_min", f.max);
  }
  if (f.q) request = request.or(`profession.ilike.%${f.q}%,sector.ilike.%${f.q}%`);
  const start = (f.page - 1) * limit;
  const { data, error, count } = await request.order("confirmed_at", { ascending: false }).order("id").range(start, start + limit - 1);
  return { rows: (data ?? []) as Successor[], count: count ?? 0, error: Boolean(error) };
}

export async function listBusinesses(f: Filters, limit = pageSize, archived = false) {
  const db = publicDatabase();
  if (!db) return { rows: [] as Business[], count: 0, error: true };
  const transferTypes = ["vollstaendige_uebertragung", "unternehmensuebertragung", "anteilsuebertragung", "unternehmensverpachtung"];
  let request = db.from(archived ? "firmadeal_public_listing_archive" : "firmadeal_public_listings").select(businesses, { count: "exact" });
  if (!archived) request = request.in("type_of_operation", transferTypes);
  if (f.q) request = request.or(`title.ilike.%${f.q}%,description.ilike.%${f.q}%,category.ilike.%${f.q}%`);
  if (f.sector) request = request.eq("category", f.sector);
  if (f.region === "Ganz Deutschland") request = request.eq("country", "DE");
  else if (f.region === "Österreich") request = request.eq("country", "AT");
  else if (f.region === "Schweiz") request = request.eq("country", "CH");
  else if (f.region) request = request.eq("country", "DE").eq("region", f.region);
  if (f.max && f.region) request = request.lte("asking_price", f.max);
  if (!archived && f.region && (f.max || f.sort)) request = request.in("type_of_operation", transferTypes.slice(0,2));
  if (f.sort && f.region) request = request.order("asking_price", { ascending: true, nullsFirst: false });
  const start = (f.page - 1) * limit;
  const { data, count, error } = await request.order("updated_at", { ascending: false }).order("id").range(start, start + limit - 1);
  const rows = (data ?? []) as Business[];
  return { rows: archived ? rows.map(item=>({...item,archived:true})) : rows, count: count ?? 0, error: Boolean(error) };
}

export async function getBusiness(id: string, includeArchive=false): Promise<Business | null> {
  const db = publicDatabase();
  if (!db) return null;
  const { data } = await db.from("firmadeal_public_listings").select(businesses).eq("id", id).maybeSingle();
  if (data) {
    const analysis = await db.from("firmadeal_public_analysis_sections").select("*").eq("id", id).maybeSingle();
    return { ...data, analysis_sections: analysis.data?.analysis_sections,
      asking_price_note: analysis.data?.asking_price_note, operating_summary: analysis.data?.operating_summary } as Business;
  }
  if (!includeArchive) return null;
  const {data:archive} = await db.from("firmadeal_public_listing_archive").select(businesses).eq("id",id).maybeSingle();
  return archive ? {...archive,archived:true} as Business : null;
}

export async function getSuccessor(id: string) {
  const { data } = await publicDatabase()?.from("firmadeal_public_successors").select(successors).eq("id", id).maybeSingle() ?? {};
  return (data as Successor | null) ?? null;
}

export function searchHref(path: string, f: Partial<Filters> & {archivseite?:number}) {
  const query = new URLSearchParams();
  for (const [k,v] of Object.entries(f)) if (v && !(k === "page" && v === 1)) query.set(k, String(v));
  return query.size ? `${path}?${query}` : path;
}

// Match the 90-day publication window in firmadeal_public_successors.
export function successorCutoff() {
  return new Date(Date.now() - 90 * 86400000).toISOString();
}
