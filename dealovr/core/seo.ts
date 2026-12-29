import { localPages } from "./local-markets.ts";
import { industryPath, sectors } from "./industries.ts";

export const origin = "https://dealovr.vercel.app";
export const publicPages = new Map<string, [string, string]>([
  [
    "/",
    [
      "Free Business Valuation & US Business Marketplace",
      "Estimate your business value from owner earnings, compare sales by industry and prepare a private listing. Dealovr charges no sales commission.",
    ],
  ],
  [
    "/sell",
    [
      "Sell Your Business With No Sales Commission",
      "Prepare a private listing, set an asking price and choose a publishing plan. Talk directly to buyers and review their offers on Dealovr.",
    ],
  ],
  [
    "/pricing",
    [
      "Business Listing Fees & Seller Plans",
      "Compare monthly listing plans, placement options and fees. Start a private draft for free and pay no sales commission when your business sells.",
    ],
  ],
  [
    "/valuation",
    [
      "Small Business Valuation Calculator | SDE Multiples",
      "Estimate a US business from annual owner earnings. Explore cash flow multiples, calculate SDE and review reported time on market by industry.",
    ],
  ],
  [
    "/how-it-works",
    [
      "How to Buy or Sell a Business on Dealovr",
      "Follow the steps from an initial valuation to buyer inquiries, financial review and handover. Learn how to prepare a listing or approach a seller.",
    ],
  ],
  [
    "/financing",
    [
      "Business Acquisition Loan Calculator",
      "Model a purchase price, down payment, loan terms and seller financing. Compare annual debt payments with available earnings before contacting a lender.",
    ],
  ],
  [
    "/industries",
    [
      "Business Valuation Multiples by Industry",
      `Compare ${sectors.length} US industries by cash flow multiple, sales volume and median days on market. Explore valuation examples and records to check before a sale.`,
    ],
  ],
]);
for (const [path,meta] of localPages) publicPages.set(path,meta);
export const publicPaths = [
  ...publicPages.keys(),
  ...sectors.map(industryPath),
  industryPath("Pool maintenance"),
];
export function production() {
  return (
    process.env.VERCEL_ENV === "production" &&
    process.env.VERCEL_PROJECT_ID === "prj_GGtdyF7pYWFcohCyg0l5uIvq2GVM"
  );
}
export function pageMeta(path: string, title: string, description: string) {
  const index = production() && publicPaths.includes(path);
  const url = origin + path;
  return {
    title,
    description,
    robots: { index, follow: index },
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      siteName: "Dealovr",
      type: "website" as const,
      url,
      locale: "en_US",
      images: [origin + "/social.png"],
    },
    twitter: {
      card: "summary_large_image" as const,
      title,
      description,
      images: [origin + "/social.png"],
    },
  };
}
