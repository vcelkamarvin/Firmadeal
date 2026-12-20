import type { Business,Filters } from "@/lib/firmadeal-catalog";
import { usePreviewSuccessors } from "@/lib/firmadeal-preview-successors";

export const previewOffers = [
  {
    "id": "cdd6214e-130a-42e5-b517-000000000001",
    "title": "Metallverarbeitung mit CNC-Fertigung",
    "category": "Produktion",
    "region": "Baden-Württemberg",
    "asking_price": 720000,
    "employees_range": "12–18",
    "revenue_range": "1,5–2 Mio.",
    "description": "Fertigung kleiner Serien mit eigenem Maschinenpark. Der Inhaber möchte den Übergang begleiten.",
    "country": "DE",
    "type_of_operation": "unternehmensuebertragung",
    "updated_at": "2026-12-20T08:00:00Z",
    "images": [
      "https://dgfradkmlelexoaayqfg.supabase.co/storage/v1/object/public/listing-images/1781254099173-73oa99tnl0s.png"
    ]
  },
  {
    "id": "cdd6214e-130a-42e5-b517-000000000002",
    "title": "Malerbetrieb mit vier Kolonnen",
    "category": "Handwerk",
    "region": "Hessen",
    "asking_price": 310000,
    "employees_range": "8–12",
    "revenue_range": "700.000–900.000",
    "description": "Innenausbau und Fassadenarbeiten für Gewerbe und private Kunden. Maschinen und Fahrzeuge können mit übernommen werden.",
    "country": "DE",
    "type_of_operation": "unternehmensuebertragung",
    "updated_at": "2026-12-20T08:00:00Z",
    "images": [
      "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&h=600&fit=crop"
    ]
  },
  {
    "id": "cdd6214e-130a-42e5-b517-000000000003",
    "title": "Fachgeschäft für Schmuck und Uhren",
    "category": "Einzelhandel",
    "region": "Thüringen",
    "asking_price": 180000,
    "employees_range": "3–5",
    "revenue_range": "300.000–500.000",
    "description": "Ladengeschäft in zentraler Lage mit Werkstatt und wiederkehrenden Serviceaufträgen.",
    "country": "DE",
    "type_of_operation": "unternehmensuebertragung",
    "updated_at": "2026-12-20T08:00:00Z",
    "images": [
      "https://dgfradkmlelexoaayqfg.supabase.co/storage/v1/object/public/listing-images/1781253402047-ltz7f6bh2i.png"
    ]
  },
  {
    "id": "cdd6214e-130a-42e5-b517-000000000004",
    "title": "Softwarebetrieb für Lager und Transport",
    "category": "IT & Tech",
    "region": "Bremen",
    "asking_price": 490000,
    "employees_range": "6–10",
    "revenue_range": "500.000–800.000",
    "description": "Bestandskunden aus der Logistik nutzen die Software im Tagesgeschäft. Das Team betreut Entwicklung und Kundenservice.",
    "country": "DE",
    "type_of_operation": "unternehmensuebertragung",
    "updated_at": "2026-12-20T08:00:00Z",
    "images": [
      "https://dgfradkmlelexoaayqfg.supabase.co/storage/v1/object/public/listing-images/1779807863672-97o4cyakck.jpg"
    ]
  },
  {
    "id": "cdd6214e-130a-42e5-b517-000000000005",
    "title": "Eiscafé mit eigener Produktion",
    "category": "Gastronomie",
    "region": "Schleswig-Holstein",
    "asking_price": 145000,
    "employees_range": "4–8",
    "revenue_range": "200.000–400.000",
    "description": "Saisonbetrieb mit eigener Produktion und Außenplätzen. Eine Einarbeitung ist vorgesehen.",
    "country": "DE",
    "type_of_operation": "unternehmensuebertragung",
    "updated_at": "2026-12-20T08:00:00Z",
    "images": [
      "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&h=600&fit=crop"
    ]
  },
  {
    "id": "cdd6214e-130a-42e5-b517-000000000006",
    "title": "Umzugsbetrieb mit Lagerhalle",
    "category": "Transport & Logistik",
    "region": "Schleswig-Holstein",
    "asking_price": 385000,
    "employees_range": "10–15",
    "revenue_range": "800.000–1,1 Mio.",
    "description": "Umzüge für Firmen und Privatkunden mit eingespielter Disposition und Lagerkapazitäten.",
    "country": "DE",
    "type_of_operation": "unternehmensuebertragung",
    "updated_at": "2026-12-20T08:00:00Z",
    "images": [
      "https://dgfradkmlelexoaayqfg.supabase.co/storage/v1/object/public/listing-images/1780409354502-d4ko3187xi.jpg"
    ]
  },
  {
    "id": "cdd6214e-130a-42e5-b517-000000000007",
    "title": "Innenausbau und Trockenbau",
    "category": "Handwerk",
    "region": "Baden-Württemberg",
    "asking_price": 275000,
    "employees_range": "7–10",
    "revenue_range": "600.000–850.000",
    "description": "Ausbauarbeiten für regionale Bauunternehmen. Die Stammbelegschaft übernimmt laufende Aufträge.",
    "country": "DE",
    "type_of_operation": "unternehmensuebertragung",
    "updated_at": "2026-12-20T08:00:00Z",
    "images": [
      "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800&h=600&fit=crop"
    ]
  },
  {
    "id": "cdd6214e-130a-42e5-b517-000000000008",
    "title": "Studio für Naturkosmetik",
    "category": "Gesundheit",
    "region": "Sachsen",
    "asking_price": 98000,
    "employees_range": "2–4",
    "revenue_range": "100.000–250.000",
    "description": "Kleines Team mit wiederkehrenden Terminen, eigener Ausstattung und Mietvertrag für den Standort.",
    "country": "DE",
    "type_of_operation": "unternehmensuebertragung",
    "updated_at": "2026-12-20T08:00:00Z",
    "images": [
      "https://dgfradkmlelexoaayqfg.supabase.co/storage/v1/object/public/listing-images/1781252097495-k8541w6todi.png"
    ]
  },
  {
    "id": "cdd6214e-130a-42e5-b517-000000000009",
    "title": "Digitalagentur mit laufenden Kundenverträgen",
    "category": "IT & Tech",
    "region": "Niedersachsen",
    "asking_price": 325000,
    "employees_range": "5–8",
    "revenue_range": "450.000–650.000",
    "description": "Kundenbetreuung, Webanalyse und Suchmaschinenoptimierung. Laufende Leistungen sind dokumentiert.",
    "country": "DE",
    "type_of_operation": "unternehmensuebertragung",
    "updated_at": "2026-12-20T08:00:00Z",
    "images": [
      "https://dgfradkmlelexoaayqfg.supabase.co/storage/v1/object/public/listing-images/1780409938826-jxh4te21lra.jpg"
    ]
  }
] satisfies Business[];

export function findPreviewOffer(id:string) {
  return usePreviewSuccessors ? previewOffers.find(offer=>offer.id===id) ?? null : null;
}

export function previewBusinesses(filters:Filters,limit:number): {rows:Business[];count:number;error:boolean} {
  const keyword = filters.q.toLocaleLowerCase("de");
  const matches = previewOffers.filter(row => (!filters.region || filters.region==="Ganz Deutschland" || row.region===filters.region) &&
    (!filters.sector || row.category===filters.sector) && (!filters.max || !filters.region || row.asking_price<=filters.max) &&
    (!keyword || `${row.title} ${row.description}`.toLocaleLowerCase("de").includes(keyword)));
  if(filters.sort && filters.region)matches.sort((a,b)=>a.asking_price-b.asking_price);
  const offset=(filters.page-1)*limit;
  return {rows:matches.slice(offset,offset+limit),count:matches.length,error:false};
}
