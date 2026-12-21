import type { Filters, Successor } from "@/lib/firmadeal-catalog";

export const usePreviewSuccessors =
  process.env.VERCEL_ENV === "preview" && process.env.VERCEL_GIT_COMMIT_REF === "demo/firmadeal-kaufgesuche-v2";

type Profile = [profession: string, title: string, sector: string, region: string, role: Successor["role"],
  years: number, months: number, minimum: number, maximum: number, motivation: string];

const profiles: Profile[] = [
  ["Produktionsleiterin", "Produktionsleiterin sucht Metallbetrieb", "Produktion", "Bayern", "operator", 12, 12, 500000, 1200000, "Sucht einen Metallbetrieb mit eingespielter Belegschaft. Möchte den Betrieb selbst führen und die Ausbildung ausbauen."],
  ["Elektromeister", "Elektromeister sucht Betrieb mit Kundendienst", "Handwerk", "Nordrhein-Westfalen", "operator", 8, 9, 180000, 450000, "Will einen Elektrofachbetrieb mit Wartungsverträgen in der Region weiterführen. Wünscht eine gemeinsame Übergangsphase für das Team und den Kundenstamm."],
  ["Masterstudentin im letzten Semester", "Gründerteam sucht kleinen Onlineshop", "E-Commerce", "Berlin", "operator", 2, 18, 20000, 85000, "Sucht mit einer Mitgründerin einen kleinen Onlineshop. Der Einstieg wäre nach dem Abschluss möglich. Beide möchten zunächst ein überschaubares Sortiment betreuen."],
  ["Erfahrener Spediteur", "Spedition sucht regionale Ergänzung", "Transport & Logistik", "Hamburg", "strategic", 22, 12, 750000, 2500000, "Möchte einen regionalen Speditionsbetrieb erwerben, um zusätzliche feste Touren zu übernehmen. Eine eigene Disposition vor Ort ist willkommen."],
  ["Ehemalige Geschäftsführerin", "Erfahrene Geschäftsführerin sucht Beteiligung", "Dienstleistungen", "Niedersachsen", "investor", 29, 12, 150000, 650000, "Sucht nach dem Ausstieg aus dem Tagesgeschäft eine Beteiligung und möchte ein bestehendes Team bei der Übergabe begleiten."],
  ["Konditormeisterin", "Konditormeisterin sucht Café zur Pacht", "Gastronomie", "Sachsen", "lease", 10, 6, 1600, 4200, "Sucht ein Café mit Backstube zur Pacht. Eigene Rezepte und Erfahrung in der Personalplanung sind vorhanden."],
  ["Technischer Leiter", "Technischer Leiter sucht IT-Dienstleister", "IT & Tech", "Baden-Württemberg", "operator", 14, 12, 300000, 900000, "Sucht einen IT-Dienstleister mit laufenden Kundenverträgen. Das bestehende Team soll die Kunden weiter betreuen."],
  ["Paar aus dem Einzelhandel", "Kaufmannspaar sucht Fachgeschäft", "Einzelhandel", "Schleswig-Holstein", "operator", 16, 9, 90000, 310000, "Möchte vor Ort einen Fachhandel fortführen und das bestehende Sortiment um Reparatur und Service ergänzen."],
  ["Zwei ausgebildete Landwirte", "Zwei Landwirte suchen Hof zur Pacht", "Landwirtschaft", "Brandenburg", "lease", 6, 24, 2300, 7500, "Suchen einen Hof mit langfristiger Pachtmöglichkeit. Ein geordneter Übergang über zwei Saisons ist möglich."],
  ["Beteiligungsmanager eines Wachstumsfonds", "Wachstumsfonds sucht Energiedienstleister", "Energie", "Hessen", "investor", 17, 15, 700000, 2100000, "Sucht eine Beteiligung an einem technischen Dienstleister für Energie. Das bestehende Management soll den Ausbau von Wartung und Außendienst weiterführen."],
  ["Ergotherapeutin", "Ergotherapeutin sucht Praxis mit Team", "Gesundheit", "Rheinland-Pfalz", "operator", 11, 12, 120000, 320000, "Möchte eine Praxis mit bestehendem Team übernehmen und die Behandlungen am Standort fortführen."],
  ["Berufsschullehrer im Ruhestand", "Zwei Fachkräfte suchen Bildungsträger", "Bildung", "Mecklenburg-Vorpommern", "operator", 26, 18, 45000, 160000, "Sucht gemeinsam mit einer jüngeren Geschäftspartnerin einen Bildungsträger für berufliche Weiterbildung. Er möchte die Übergabe begleiten und sie die operative Leitung übernehmen lassen."],
  ["Partner einer Kreativagentur", "Kreativagentur sucht Designbetrieb", "Medien & Marketing", "Bremen", "strategic", 9, 6, 140000, 480000, "Sucht einen Design- oder Produktionsbetrieb mit Stammkundschaft und eigenständigem Team. Laufende Kundenprojekte sollen in der bestehenden Struktur weitergeführt werden."],
  ["Kaufmännischer Leiter", "Kaufmännischer Leiter sucht Maklerbeteiligung", "Finanzen & Versicherung", "Saarland", "investor", 19, 12, 250000, 850000, "Interessiert sich für eine Beteiligung an einem Maklerbetrieb mit wiederkehrenden Bestandsprovisionen."],
  ["Inhaberin einer Hausverwaltung", "Hausverwaltung sucht Zukauf in Thüringen", "Immobilien", "Thüringen", "strategic", 15, 15, 220000, 600000, "Möchte ihr regionales Verwaltungsgebiet erweitern. Eine Übergangszeit mit dem bisherigen Inhaber ist willkommen."],
];

const successors = profiles.map(([profession,title,sector,region,role,years,months,budget_min,budget_max,motivation],i) => ({
  id: "dccb8115-130a-42e5-b517-" + String(i+1).padStart(12,"0"),
  profession,title,sector,region,role,years,months,budget_min,budget_max,motivation,currency:"EUR",
  confirmed_at:"2026-12-20T00:00:00Z",
}));

export const previewSuccessorPageSize = successors.length;

export function previewSuccessor(id: string) {
  return usePreviewSuccessors ? successors.find(row=>row.id === id) ?? null : null;
}

export function previewSuccessorCount(region: string) {
  return successors.filter(row=>row.region === region).length;
}

export function previewSuccessors(f: Filters, limit: number) {
  const keyword = f.q.toLocaleLowerCase("de");
  const matches = successors.filter(row => (!f.role || row.role === f.role) &&
    (!f.sector || row.sector === f.sector) &&
    (!f.region || f.region === "Ganz Deutschland" || row.region === f.region) &&
    (!keyword || (row.title + " " + row.profession + " " + row.sector + " " + row.motivation).toLocaleLowerCase("de").includes(keyword)) &&
    (!f.max || !f.region || !f.role || f.role === "lease" || row.budget_min <= f.max));
  const start = (f.page-1)*limit;
  return {rows:matches.slice(start,start+limit),count:matches.length,error:false};
}
