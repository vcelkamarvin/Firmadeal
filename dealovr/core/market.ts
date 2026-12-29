export const provenance = {
  geography: "United States",
  year: 2025,
  source: "https://www.bizbuysell.com/insight-report-data-tables/",
  verified: "2026-12-22",
  statistic: "Mean reported cash flow multiple and median days on market",
  usage:
    "Attributed factual references in demo. Check publication terms before commercial release.",
};
export const rates: Record<
  string,
  { multiple: number; days: number; sales: number; source: string }
> = {};
const observations: [string, number, number, number][] = [
  ["Cleaning", 2.3, 153, 154],
  ["Landscaping", 2.56, 173, 211],
  ["HVAC", 2.8, 181, 123],
  ["Laundromats", 4.12, 138, 169],
  ["Coffee shops", 2.28, 154, 253],
  ["Restaurants", 2.26, 189, 1774],
  ["Bakeries", 2.68, 207, 93],
  ["Plumbing", 2.62, 209, 61],
  ["Automotive repair", 2.7, 207, 247],
  ["Car washes", 4.73, 174, 32],
  ["Electrical and mechanical contracting", 2.94, 250, 57],
  ["Accounting and tax practices", 2.33, 169, 194],
  ["Dental practices", 3.28, 199, 22],
  ["Apparel stores", 2.22, 142, 119],
  ["Trucking", 3.11, 231, 34],
  ["Moving and shipping", 2.86, 189, 62],
  ["E-commerce", 3.33, 85, 339],
  ["Software", 3.41, 180, 49],
  ["Metal manufacturing", 3.7, 212, 39],
  ["Property management", 2.72, 129, 59],
  ["Pest control", 2.35, 108, 28],
  ["Pet grooming", 2.15, 193, 69],
  ["Child care", 3.4, 178, 78],
  ["Gyms and fitness centers", 2.44, 166, 79],
];
for (const [sector, multiple, days, sales] of observations)
  rates[sector] = { multiple, days, sales, source: provenance.source };
