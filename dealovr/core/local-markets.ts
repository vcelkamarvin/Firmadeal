import source from "./local-data.json" with { type: "json" };
import { states, slug, stateUrl } from "./data.ts";

export type LocalStats = {
  est: number;
  previous: number;
  jobs: number;
  mix: Record<string, number>;
};
export type City = LocalStats & {
  name: string;
  code: string;
  zipCount: number;
  comparable: number;
  zips: { zip: string; est: number }[];
};
export const totals: Record<string, LocalStats> = source.states;
export const cities = source.cities as City[];
export const cityPath = (c: City) => "/cities/" + slug(c.name + ", " + c.code);
export const byState = Object.keys(totals)
  .sort((a, b) => states[a].localeCompare(states[b], "en-US"))
  .map((code) => ({
    code,
    name: states[code],
    path: stateUrl(code),
    cities: cities.filter((c) => c.code === code).sort((a, b) => b.est - a.est),
  }));
export const localPages = new Map<string, [string, string]>([
  [
    "/locations",
    [
      "US business markets by state and city",
      `Compare employer locations, industry mix and local employment in 50 states and ${cities.length} city markets. Estimate the value of your business before listing it.`,
    ],
  ],
]);
export const number = (n: number) => n.toLocaleString("en-US");
export function change(stats: LocalStats | City) {
  const pct =
    100 *
    (("comparable" in stats ? stats.comparable : stats.est) / stats.previous -
      1);
  return (pct > 0 ? "+" : "") + pct.toFixed(1) + "%";
}
for (const state of byState) {
  const { name, path, code } = state;
  localPages.set(path, [
    `Selling a business in ${name} | Market data`,
    `Explore ${number(totals[code].est)} employer establishments across ${name} in 2023. Compare ${state.cities[0].name} and ${state.cities[1].name}, then estimate your business value.`,
  ]);
  for (const c of state.cities)
    localPages.set(cityPath(c), [
      `${c.name}, ${code} business valuation & market guide`,
      `Compare ${c.name} postal areas including ZIP ${c.zips[0].zip} with ${name}. See employer counts, jobs and industry data, then calculate a business value from earnings.`,
    ]);
}
// Census industries can cover more activity than the related transaction guide.
export const sectorsByNaics: Record<string, [string, string]> = {
  "561720": ["Janitorial services", "Cleaning"],
  "561730": ["Landscaping services", "Landscaping"],
  "722511": ["Full-service restaurants", "Restaurants"],
  "811111": ["General auto repair", "Automotive repair"],
  "621210": ["Dentist offices", "Dental practices"],
  "624410": ["Child day care", "Child care"],
  "812310": ["Coin-operated laundries", "Laundromats"],
  "238220": ["Plumbing and HVAC", "HVAC"],
  "541211": ["CPA offices", "Accounting and tax practices"],
  "812910": ["Pet care services", "Pet grooming"],
  "713940": ["Fitness and recreation", "Gyms and fitness centers"],
  "561710": ["Pest control", "Pest control"],
  "811192": ["Car washes", "Car washes"],
};
