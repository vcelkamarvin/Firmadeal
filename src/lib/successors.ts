import { CATEGORIES, REGIONS_BY_COUNTRY } from "./types";

export const management = [
  "Ich übernehme die Geschäftsführung",
  "Bestehende Geschäftsführung bleibt",
  "Noch offen",
];
export const choices = {
  sector: CATEGORIES,
  country: Object.keys(REGIONS_BY_COUNTRY),
  experience: [
    "Führung eines Betriebs",
    "Teamleitung",
    "Fachpraxis in der Branche",
    "Beteiligung als Kapitalgeber",
    "Erste Übernahme",
  ],
  horizon: [
    "Innerhalb von 6 Monaten",
    "In 6 bis 12 Monaten",
    "In 1 bis 3 Jahren",
    "Zeitlich flexibel",
  ],
  intent: [
    "Betrieb eigenständig weiterführen",
    "Schrittweise modernisieren",
    "Standort ausbauen",
    "Kapital bereitstellen",
    "Strategisch erweitern",
  ],
  preserve: [
    "Team und Arbeitsplätze",
    "Name und Tradition",
    "Standort",
    "Kundenbeziehungen",
    "Produktqualität",
  ],
  management,
};
export const labels = {
  sector: "Branche",
  country: "Land",
  region: "Region",
  experience: "Erfahrung",
  horizon: "Übernahme",
  intent: "Mein Vorhaben",
  preserve: "Das soll bleiben",
  management: "Wer führt den Betrieb weiter?",
  lo: "Budget von (€)",
  hi: "Budget bis (€)",
};
export const blankProfile = {
  sector: "",
  country: "DE",
  region: "",
  lo: "",
  hi: "",
  experience: "",
  horizon: "",
  intent: "",
  preserve: "",
  management: "",
};
export type Profile = typeof blankProfile;
export type PublicProfile = Omit<Profile, "lo" | "hi"> & {
  lo: number | null;
  hi: number | null;
  id: string;
};
export type Example = Omit<PublicProfile, "id"> & {
  title: string;
  area: string;
};
export function matches(
  p: Example,
  f: ReturnType<typeof normalize>,
  unknown: boolean,
) {
  if (
    (["sector", "country", "horizon", "intent", "management"] as const).some(
      (k) => f[k] && p[k] !== f[k],
    )
  )
    return false;
  if (
    f.region &&
    (!f.country ||
      p.country !== f.country ||
      (p.region && p.region !== f.region))
  )
    return false;
  if (f.lo === null && f.hi === null) return true;
  if (p.lo === null && p.hi === null) return unknown;
  return (
    (f.hi === null || p.lo === null || p.lo <= f.hi) &&
    (f.lo === null || p.hi === null || p.hi >= f.lo)
  );
}
export function budget(x: unknown) {
  if (x == null || (typeof x === "string" && !x.trim())) return null;
  if (
    (typeof x !== "number" && typeof x !== "string") ||
    !/^[1-9]\d{0,11}$/.test(String(x))
  )
    throw Error("Ungültiges Budget");
  return Number(x);
}
export function normalize(raw: Partial<Profile>, filter = false) {
  const lo = budget(raw.lo),
    hi = budget(raw.hi);
  if (lo !== null && hi !== null && lo > hi) throw Error("Budget prüfen");
  const data = { ...blankProfile, country: "" };
  for (const key of Object.keys(choices) as (keyof typeof choices)[]) {
    const value = raw[key] ?? "";
    if (!choices[key].includes(value) && !(filter && value === ""))
      throw Error("Bitte alle Angaben auswählen");
    data[key] = value;
  }
  if (raw.region && !REGIONS_BY_COUNTRY[data.country]?.includes(raw.region))
    throw Error("Region prüfen");
  data.region = raw.region || "";
  return { ...data, lo, hi };
}
export const euro = (v: number) => v.toLocaleString("de-DE") + " €";
export function range(p: { lo: number | null; hi: number | null }) {
  if (p.lo && p.hi) return euro(p.lo) + " – " + euro(p.hi);
  return p.lo ? "Ab " + euro(p.lo) : p.hi ? "Bis " + euro(p.hi) : "Auf Anfrage";
}
