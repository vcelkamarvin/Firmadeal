import { CATEGORIES, REGIONS_BY_COUNTRY } from "./types";

export const blank = {
  category: "",
  region: "",
  title: "",
  employees: "",
  revenue: "",
  price: "",
  description: "",
  handover: "",
};
export type Sale = typeof blank;
export const transitions = [
  "Nach Vereinbarung",
  "Kurzfristig",
  "In 6 bis 12 Monaten",
  "In mehr als einem Jahr",
];
export const fields = Object.keys(blank) as (keyof Sale)[];
export function parseSale(input: unknown): Sale | null {
  if (!input || typeof input !== "object") return null;
  const data = { ...blank };
  for (const key of fields) {
    const v = (input as Record<string, unknown>)[key];
    if (typeof v !== "string" || v.length > 1500) return null;
    data[key] = v.trim();
  }
  return data;
}
const contact = /@|https?:|www\.|\.[a-z]{2,}\b|(?:\d[ ()+./-]*){7}|[<>]/i;
export function problem(d: Sale, step: number) {
  if (step === 0 && (!CATEGORIES.includes(d.category) || !country(d)))
    return "Bitte wählen Sie Branche und Region.";
  if (
    step === 1 &&
    (d.title.trim().length < 5 || d.title.length > 90 || contact.test(d.title))
  )
    return "Bitte geben Sie einen Titel mit 5–90 Zeichen ohne Kontaktangaben ein.";
  if (step === 1 && d.employees && !/^[1-9]\d{0,5}$/.test(d.employees))
    return "Bitte geben Sie eine positive Mitarbeiterzahl mit bis zu sechs Stellen ein.";
  if (
    step === 2 &&
    [d.revenue, d.price].some((n) => n && !/^[1-9]\d{0,11}$/.test(n))
  )
    return "Bitte geben Sie ganze positive Eurobeträge mit bis zu zwölf Stellen ohne Trennzeichen ein.";
  if (
    step === 3 &&
    (d.description.trim().length < 30 ||
      contact.test(d.description) ||
      !transitions.includes(d.handover))
  )
    return "Bitte beschreiben Sie Ihren Betrieb in mindestens 30 Zeichen ohne Kontaktangaben und wählen Sie einen Übergabezeitraum.";
  return "";
}
export const complete = (d: Sale) => [0, 1, 2, 3].every((s) => !problem(d, s));
function country(d: Sale) {
  return Object.keys(REGIONS_BY_COUNTRY).find((k) =>
    REGIONS_BY_COUNTRY[k].includes(d.region),
  );
}
export function project(d: Sale) {
  return {
    category: d.category,
    city: d.region,
    region: d.region,
    country: country(d),
    title: d.title.trim(),
    description: d.description.trim() + "\n\nÜbergabe: " + d.handover,
    employees: Number(d.employees) || null,
    asking_price: Number(d.price) || null,
    price_confidential: !d.price,
  };
}
export function stage(
  name:
    | "estimate_start"
    | "estimate_complete"
    | "checkout_start"
    | "draft_start"
    | "draft_preview",
) {
  performance.mark(name);
}
