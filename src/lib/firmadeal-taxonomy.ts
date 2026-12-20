export const roles = {
  operator: "Selbst übernehmen",
  strategic: "Strategisch zukaufen",
  investor: "Kapital investieren",
  lease: "Betrieb pachten",
};

export const professions = ["Produktionsleitung", "Handwerksmeister/in", "Geschäftsführung", "Kaufmännische Leitung",
  "Technische Leitung", "Unternehmer/in", "Fachkraft", "Investitionsgesellschaft", "Andere Erfahrung"];

export { CATEGORIES as sectors } from "@/lib/types";

export const states = ["Schleswig-Holstein", "Hamburg", "Niedersachsen", "Bremen", "Nordrhein-Westfalen",
  "Hessen", "Rheinland-Pfalz", "Baden-Württemberg", "Bayern", "Saarland", "Berlin", "Brandenburg",
  "Mecklenburg-Vorpommern", "Sachsen", "Sachsen-Anhalt", "Thüringen"];
export const regions = ["Ganz Deutschland", ...states, "Österreich", "Schweiz"];


import type { OperationType } from "@/lib/types";

export const saleTypes:Record<OperationType,string> = {
  vollstaendige_uebertragung:"Gesamtes Unternehmen verkaufen",
  unternehmensuebertragung:"Unternehmen ohne Immobilie verkaufen",
  anteilsuebertragung:"Anteile verkaufen",
  unternehmensverpachtung:"Betrieb verpachten",
  gewerbeimmobilie:"Gewerbeimmobilie verkaufen",
  immobilienvermietung:"Gewerbefläche vermieten",
};
