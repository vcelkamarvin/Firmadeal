import photos from "./photos.json" with {type:"json"};
export const market = {
  country: "US",
  language: "en-US",
  currency: "USD",
  brand: "Dealovr",
  domain: "dealover.com",
  demo: true,
};
export const usd = (v: number) =>
  v.toLocaleString(market.language, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
export const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-$/, "");
export const states = Object.fromEntries(
  "FL Florida|TX Texas|AZ Arizona|NC North Carolina|GA Georgia|CA California|NY New York|OH Ohio|AL Alabama|AK Alaska|AR Arkansas|CO Colorado|CT Connecticut|DE Delaware|HI Hawaii|ID Idaho|IL Illinois|IN Indiana|IA Iowa|KS Kansas|KY Kentucky|LA Louisiana|ME Maine|MD Maryland|MA Massachusetts|MI Michigan|MN Minnesota|MS Mississippi|MO Missouri|MT Montana|NE Nebraska|NV Nevada|NH New Hampshire|NJ New Jersey|NM New Mexico|ND North Dakota|OK Oklahoma|OR Oregon|PA Pennsylvania|RI Rhode Island|SC South Carolina|SD South Dakota|TN Tennessee|UT Utah|VT Vermont|VA Virginia|WA Washington|WV West Virginia|WI Wisconsin|WY Wyoming"
    .split("|")
    .map((s) => [s.slice(0, 2), s.slice(3)]),
);
export const industries = [
  [
    "Specialty Coffee Shop",
    "Restaurants",
    "Coffee shops",
    "Morning commuters order at the espresso bar. The shift lead tracks pastry waste and adjusts the next order after lunch.",
    "espresso machines and grinders",
    "weekday foot traffic",
    "office coffee delivery",
  ],
  [
    "Pool Maintenance Company",
    "Home Services",
    "Pool maintenance",
    "Homeowners pay monthly for weekly service. Technicians balance water chemistry on fixed routes and quote pump repairs separately.",
    "service trucks and test kits",
    "drive time between pools",
    "equipment upgrades",
  ],
  [
    "Auto Repair Shop",
    "Automotive",
    "Automotive repair",
    "Service writers turn inspections into estimates. Once drivers approve the work, mechanics bill for labor and parts by repair order.",
    "lifts and diagnostic tools",
    "technician retention",
    "fleet service agreements",
  ],
  [
    "Commercial Cleaning Company",
    "Cleaning",
    "Commercial cleaning",
    "Office managers sign monthly service agreements after a walkthrough. Evening crews work from site checklists and supervisors inspect before opening.",
    "floor scrubbers and supply carts",
    "contract renewal dates",
    "daytime porter services",
  ],
  [
    "HVAC Service Contractor",
    "HVAC",
    "HVAC",
    "Dispatch assigns residential repair calls by zone. Technicians diagnose on site and offer seasonal checkups alongside installations.",
    "service vans and gauges",
    "summer call volume and licensing",
    "maintenance memberships",
  ],
  [
    "Landscape & Lawn Care",
    "Landscaping",
    "Lawn care",
    "Crews follow weekly mowing routes for homeowners and associations. Managers quote planting and irrigation work between scheduled stops.",
    "mowers and trailers",
    "weather delays",
    "irrigation repairs",
  ],
  [
    "Metal Fabrication Shop",
    "Manufacturing",
    "Metal fabrication",
    "Builders submit drawings for short runs. Estimators price steel and machine time before welders fabricate and inspect each batch.",
    "welding bays and cutting tables",
    "steel price changes",
    "repeat component orders",
  ],
  [
    "Neighborhood Bakery",
    "Restaurants",
    "Bakeries",
    "Bakers start overnight using cafe preorders. The front counter sells the remaining loaves and pastries directly to walk-ins.",
    "ovens and proofers",
    "spoilage and ingredient prices",
    "wholesale deliveries",
  ],
  [
    "Plumbing Contractor",
    "Home Services",
    "Plumbing",
    "Property managers call a central dispatcher for leaks and fixture replacements. Crews bill parts and labor after each visit.",
    "pipe presses and drain cameras",
    "licensed crew availability",
    "scheduled inspections",
  ],
  [
    "Residential Cleaning Service",
    "Cleaning",
    "Residential cleaning",
    "Households book weekly or biweekly visits. Team leads schedule rooms by estimated hours and collect payment after each clean.",
    "vacuums and cleaning kits",
    "missed appointments",
    "move-out packages",
  ],
  [
    "Electrical Contractor",
    "Construction",
    "Electrical contracting",
    "Electricians bid remodels from contractor plans. The office orders panels, arranges inspections and invoices at project milestones.",
    "meters and cable tools",
    "permit delays",
    "panel upgrades",
  ],
  [
    "Roofing Company",
    "Construction",
    "Roofing",
    "Estimators inspect roofs for homeowners. Teams stage shingles by project and photograph the final installation before invoicing.",
    "trailers and lifts",
    "warranty exposure",
    "gutter installations",
  ],
  [
    "Commercial Laundry",
    "Cleaning",
    "Laundry",
    "Hospitality clients send linens by scheduled pickup. The plant washes and folds by account and invoices by weight.",
    "washers and dryers",
    "utility rates",
    "towel rentals",
  ],
  [
    "Industrial Equipment Repair",
    "Manufacturing",
    "Industrial services",
    "Plant managers call for breakdowns. Mechanics rebuild motors at the shop and charge travel, materials and hours.",
    "lathes and test benches",
    "parts lead times",
    "preventive maintenance",
  ],
  [
    "Accounting Practice",
    "Professional Services",
    "Accounting firms",
    "Small employers pay monthly for bookkeeping. Staff reconcile transactions and prepare year-end files for partner review.",
    "workstations and process manuals",
    "owner relationships",
    "payroll support",
  ],
  [
    "Property Maintenance Firm",
    "Home Services",
    "Property maintenance",
    "Rental managers submit work orders between tenancies. Crews photograph repairs and bill against approved estimates.",
    "tools and utility vehicles",
    "landlord concentration",
    "inspection rounds",
  ],
  [
    "Regional Distribution Center",
    "Transportation",
    "Logistics",
    "Retailers send replenishment orders. Warehouse teams pick by aisle and bill for handling, storage and local dispatch.",
    "racking and forklifts",
    "warehouse utilization",
    "returns processing",
  ],
  [
    "Interior Painting Company",
    "Construction",
    "Painting",
    "Estimators measure rooms and quote preparation separately. Crews complete a final walkthrough before collecting the balance.",
    "sprayers and ladders",
    "rework costs",
    "cabinet refinishing",
  ],
  [
    "E-commerce Home Goods Brand",
    "E-commerce",
    "E-commerce",
    "Customers buy small home accessories online. A fulfillment partner packs orders while the owner manages campaigns and returns.",
    "product imagery and sample stock",
    "ad costs",
    "product bundles",
  ],
  [
    "Auto Detailing Studio",
    "Automotive",
    "Auto detailing",
    "Drivers book interior and paint treatments online. Bay leads inspect finishes at pickup and offer repeat appointments.",
    "polishers and extractors",
    "bay utilization",
    "ceramic coatings",
  ],
  [
    "Residential Construction Firm",
    "Construction",
    "Construction",
    "Families commission additions. Project leads coordinate subcontractors and invoice against completed build stages.",
    "site equipment and vehicles",
    "subcontractor availability",
    "kitchen renovations",
  ],
  [
    "Express Car Wash",
    "Automotive",
    "Car washes",
    "Drivers purchase single washes or monthly passes. Staff maintain the wash line and replenish chemicals daily.",
    "wash equipment and vacuums",
    "equipment downtime",
    "fleet passes",
  ],
  [
    "Neighborhood Restaurant",
    "Restaurants",
    "Restaurants",
    "Kitchen staff prep from daily reservations. Servers handle dinner service and a separate station fulfills takeout orders.",
    "kitchen equipment and seating",
    "food waste",
    "private events",
  ],
  [
    "Family Dental Practice",
    "Healthcare",
    "Dental practices",
    "Hygienists schedule returning patients. The front office verifies coverage and bills treatment plans after visits.",
    "chairs and imaging equipment",
    "provider continuity",
    "extended hours",
  ],
  [
    "Creative Marketing Studio",
    "Professional Services",
    "Marketing agencies",
    "Local brands buy monthly production packages. Account leads plan shoots and approve edits before delivery.",
    "cameras and production kits",
    "client churn",
    "video retainers",
  ],
  [
    "Local Delivery Fleet",
    "Transportation",
    "Transportation",
    "Dispatch consolidates store orders into daily routes. Drivers capture proof of delivery and stores pay by completed stop.",
    "delivery vans and scanners",
    "fuel costs",
    "evening routes",
  ],
  [
    "Independent Apparel Store",
    "Retail",
    "Retail",
    "Shoppers browse seasonal collections. Buyers review sell-through each week and reorder core sizes.",
    "fixtures and stock",
    "unsold inventory",
    "online pickup",
  ],
  [
    "Scheduling Software Business",
    "Technology",
    "Software",
    "Small teams subscribe per seat. Support handles onboarding and developers ship fixes on a weekly release cycle.",
    "software and documentation",
    "subscription churn",
    "calendar integrations",
  ],
];
export const cats = [...new Set(industries.map((x) => x[1]))];
export const groups = [
  ...new Set([...cats, ...industries.map((x) => x[2]), "Franchises"]),
];
export const budgets = [0, 100000, 250000, 500000, 1000000, 3000000];
export const budget = (i: number) =>
  i === 0
    ? "Under $100K"
    : [
        "",
        "$100K – $250K",
        "$250K – $500K",
        "$500K – $1M",
        "$1M – $3M",
        "$3M and up",
      ][i];
export const priceLink = (i: number) =>
  "/businesses?min=" +
  budgets[i] +
  (budgets[i + 1] ? "&max=" + (budgets[i + 1] - 1) : "");
const towns: Record<string, string[]> = {
  FL: ["Miami", "Tampa", "Orlando", "Jacksonville", "Fort Lauderdale"],
  TX: ["Houston", "Dallas", "Austin", "San Antonio", "Fort Worth"],
  NC: ["Charlotte", "Raleigh", "Greensboro"],
  GA: ["Atlanta", "Savannah"],
  AZ: ["Phoenix", "Mesa", "Scottsdale"],
  CA: ["San Diego", "Sacramento"],
  OH: ["Columbus", "Cleveland"],
  NY: ["Buffalo", "Albany"],
  CO: ["Denver", "Boulder"],
  TN: ["Nashville", "Memphis"],
};
const first = [
  "Miami",
  "Phoenix",
  "Houston",
  "Tampa",
  "Dallas",
  "Austin",
  "Charlotte",
  "Fort Lauderdale",
  "Atlanta",
  "Orlando",
  "Jacksonville",
  "San Antonio",
  "Scottsdale",
  "Raleigh",
  "Greensboro",
  "Mesa",
  "Nashville",
  "Denver",
  "San Diego",
  "Tampa",
];
const pool = Object.entries(towns).flatMap(([s, list]) =>
  Array.from(
    { length: list.length * (Object.keys(towns).indexOf(s) < 5 ? 5 : 1) },
    (_, i) => list[i % list.length],
  ),
);
for (const t of first) pool.splice(pool.indexOf(t), 1);
const cities = [...first, ...pool.map((_, i) => pool[(i * 23) % 80])];
export const inventory = cities.map((city, i) => {
  const k = i % 28,
    [name, cat, sub, operation, assets, risk, growth] = industries[k];
  const state = Object.keys(towns).find((s) => towns[s].includes(city))!;
  const id = 10479 + i,
    title =
      ["", "Established ", "Independent ", "Local "][Math.floor(i / 28)] + name;
  const price =
    [245000, 395000, 785000, 485000, 1150000, 365000, 1850000, 225000][i] ||
    (i === 62 ? 4950000 : i === 49 ? 55000 : (155 + ((i * 137) % 1325)) * 1000);
  const sde =
    [102000, 162000, 268000, 189000][i] ||
    Math.round(price / (2 + ((i * 7) % 16) / 10) / 1000) * 1000;
  const revenue =
    [518000, 740000, 1250000, 920000][i] ||
    Math.round((sde * (3.8 + ((i * 13) % 30) / 10)) / 1000) * 1000;
  const manager = Math.min(85000, Math.round(sde * 0.37)),
    ebitda = sde - manager,
    net = Math.round(ebitda * 0.71);
  const staff = Math.max(2, Math.round(revenue / (k === 3 ? 57500 : 124000))),
    year = 1997 + ((i * 7) % 26),
    hours = 12 + ((i * 11) % 38),
    recurring = k === 27 ? 95 : k === 3 ? 82 : k === 1 ? 89 : (i * 17) % 47;
  const prop = i % 8 === 6,
    finance = i % 3 !== 0 || k === 3,
    remote = [18, 24, 27].includes(k),
    days = (i * 17 + 2) % 103;
  const images = photos[k],
    base = Math.floor(i / 28) % images.length;
  const history = [2023, 2024, 2025].map((yr, j) => {
    const f = 1 - (2 - j) * (0.03 + (i % 10) / 100),
      calc = (n: number) => Math.round(n * f);
    return {
      year: yr,
      Revenue: calc(revenue),
      SDE: calc(sde),
      EBITDA: calc(ebitda),
      "Net income": calc(net),
      Employees: Math.max(1, calc(staff)),
    };
  });
  const growthRate = 100 * (revenue / history[1].Revenue - 1);
  const tags = [
    "Seller direct",
    "Confidential",
    "Equipment included",
    finance ? "Seller financing" : "",
    prop ? "Real estate included" : "",
    recurring >= 40 ? "Recurring revenue" : "",
    year <= 2005 ? "Established 20+ years" : "",
    hours < 25 ? "Management in place" : "Owner operated",
    remote ? "Online" : "",
    remote ? "Relocatable" : "",
    remote ? "Home-based" : "",
    i % 11 === 5 ? "Franchise" : "",
    i % 5 === 1 ? "Price reduced" : "",
    i % 3 ? "Inventory included" : "",
    days < 15 ? "Recently listed" : "",
    "Sample financials",
  ].filter(Boolean);
  return {
    id,
    k,
    title,
    cat,
    sub,
    operation,
    assets,
    risk,
    growth,
    state,
    city,
    place: city + ", " + state,
    price,
    sde,
    revenue,
    ebitda,
    net,
    staff,
    year,
    hours,
    recurring,
    prop,
    finance,
    remote,
    days,
    history,
    growthRate,
    tags,
    photos: [...images.slice(base), ...images.slice(0, base)],
    slug: slug(title + " " + city + " " + state),
    multiple: price / sde,
    reason: [
      "Retirement",
      "Moving out of state",
      "Family commitments",
      "Starting a new venture",
    ][i % 4],
    training: 2 + (i % 7),
  };
});
export type Biz = (typeof inventory)[number];
export const collections = [...new Set(inventory.flatMap((b) => b.tags))];
export const newest = [...inventory].sort((a, b) => a.days - b.days);
export const byId = (id: number) => inventory.find((b) => b.id === id)!;
export const categoryUrl = (c: string) =>
  "/categories/" + slug(c) + "-businesses";
export const detailUrl = (b: Biz) => "/businesses/" + b.slug;
export const cityUrl = (b: Biz) => "/cities/" + slug(b.place);
export const stateUrl = (s: string) => "/states/" + slug(states[s]);
