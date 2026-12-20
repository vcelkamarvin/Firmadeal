import type { Successor } from "@/lib/firmadeal-catalog";

export type SellerCriteria = {category:string;country:string;region:string|null;type_of_operation:string;asking_price:number|null};

export function rankSuccessors(listing:SellerCriteria, candidates:Successor[]) {
  const role = listing.type_of_operation === "anteilsuebertragung" ? "investor"
    : listing.type_of_operation === "unternehmensverpachtung" ? "lease" : "operator";
  if (["gewerbeimmobilie","immobilienvermietung"].includes(listing.type_of_operation)) return [];

  return candidates.flatMap((person) => {
    if (person.role !== role || person.currency !== (listing.country === "CH" ? "CHF" : "EUR")) return [];
    const keyRegion = listing.country === "AT" ? "Österreich" : listing.country === "CH" ? "Schweiz" : listing.region;
    const regionMatches = person.region === keyRegion || listing.country === "DE" && person.region === "Ganz Deutschland";
    if (!regionMatches || person.sector !== listing.category) return [];
    const asking = role === "operator" ? listing.asking_price : null;
    if (asking !== null && (person.budget_min !== null && asking < person.budget_min || person.budget_max !== null && asking > person.budget_max)) return [];
    const budgetMatches = asking !== null && (person.budget_min !== null || person.budget_max !== null);
    return [{person, score:65+(budgetMatches?15:0),
      reasons:["Branche und Region passen.", role === "operator" ? "Möchte den Betrieb selbst führen." : role === "investor" ? "Beteiligung gesucht." : "Pacht gesucht.",
        budgetMatches ? "Kaufpreis liegt im genannten Rahmen." : "Budgetabgleich noch offen."]}];
  }).sort((a,b) => b.score-a.score || b.person.confirmed_at.localeCompare(a.person.confirmed_at) || a.person.id.localeCompare(b.person.id));
}
