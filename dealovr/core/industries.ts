import { rates } from "./market.ts";

export const industryPath = (industry: string) =>
  "/industries/" + industry.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export const sectors = Object.keys(rates);
export const bySlug = (slug: string) =>
  sectors.find((name) => industryPath(name) === "/industries/" + slug);

// Only link samples that correspond to the same activity, not every business
// in the parent category (e.g. laundry and janitorial are different markets).
const sampleMap: Record<string, string> = {
  "Commercial cleaning": "Cleaning",
  "Residential cleaning": "Cleaning",
  "Lawn care": "Landscaping",
  "Metal fabrication": "Metal manufacturing",
  Laundry: "Laundromats",
  "Electrical contracting": "Electrical and mechanical contracting",
  "Accounting firms": "Accounting and tax practices",
};
export function guideFor(sub: string) {
  return sectors.find((name) => name === (sampleMap[sub] || sub));
}
