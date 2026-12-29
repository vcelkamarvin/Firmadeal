import { GuideShelf } from "./guides";
import { Seller, Savings } from "./seller";
import { Steps, IndustryArt } from "./steps";
import { ComparePage, Account } from "./account";
import { Heading } from "./cards";
import {
  Calculator,
  MessagesSquare,
  ShieldCheck,
  LockKeyhole,
  Landmark,
  KeyRound,
  ClipboardCheck,
  Bell,
} from "lucide-react";
import { useUser } from "./state";
import { useState } from "react";
const services = [
  [
    "Valuation",
    "Estimate value from earnings. See historical sales data where available.",
    "/valuation",
    "Available",
  ],
  [
    "Match",
    "Check your saved preferences against sample listings.",
    "/dashboard/settings",
    "Local preview",
  ],
  [
    "Verify",
    "Identity, ownership and proof of funds require independent review.",
    "/services#verification",
    "Planned",
  ],
  [
    "Vault",
    "Try a sample confidentiality agreement and access request.",
    "/dashboard/documents",
    "Local preview",
  ],
  [
    "Finance",
    "Model purchase costs and debt payments. No lending or preapproval.",
    "/financing",
    "Available",
  ],
  [
    "Closing",
    "Review the steps from an offer to handover. Escrow coordination is not available.",
    "/how-it-works",
    "Guide",
  ],
  ["Diligence", "Explore what to ask before buying.", "/resources", "Guide"],
  [
    "Alerts",
    "Save a search to run again. Email alerts are off.",
    "/dashboard/searches",
    "Local preview",
  ],
];
const icons = [
  Calculator,
  MessagesSquare,
  ShieldCheck,
  LockKeyhole,
  Landmark,
  KeyRound,
  ClipboardCheck,
  Bell,
];
const guides = [
  [
    "How to buy your first business",
    "Start with cash you can afford to commit. Set aside money for closing and the first payroll before you set your price limit.",
    "Choose a business you can run. Ask the owner to describe last Tuesday, from opening to closing. Check whether a license, a key employee or a single customer is essential. Compare tax returns, bank deposits and sales records with your professional advisers. Before signing, agree on what assets transfer and who handles the handover.",
    "/businesses",
    "Browse businesses",
    "0-6",
  ],
  [
    "What does the owner earn?",
    "Two businesses with the same profit can pay their owners very different amounts.",
    "Seller’s discretionary earnings (SDE) estimates the benefit to one working owner. Start with pretax profit. Review interest, depreciation, amortization, owner pay and documented one-time costs. Check each adjustment against records and count it once. Subtract the cost of a replacement operator if you won’t do the work yourself.",
    "/valuation",
    "Estimate business value",
    "14-2",
  ],
  [
    "How seller financing works",
    "A seller may accept part of the price over time. That changes both your initial cash and monthly bills.",
    "Ask about principal, interest rate, repayment dates and a final balloon payment. Model bank and seller debt together. A longer term can lower payments while increasing total interest. Ask a lender and attorney to review the financing terms and payment priority before committing.",
    "/financing",
    "Model a purchase",
    "7-3",
  ],
  [
    "Buying a cleaning company",
    "A full calendar can hide expensive travel time and contracts that end at closing.",
    "Map the weekly route, then compare hours billed with hours paid. Check which contracts need client consent. Review cancellation clauses, insurance, supply costs, night supervision and turnover. Ask how much revenue comes from the three largest accounts.",
    "/categories/cleaning-businesses",
    "Browse cleaning businesses",
    "3-0",
  ],
];
function Services({ short = false }) {
  return (
    <div className="grid services">
      {services.slice(0, short ? 4 : 8).map(([name, desc, url, status], i) => {
        const Icon = icons[i];
        return (
          <a key={name} href={url}>
            <Icon />
            <h3>Dealovr {name}</h3>
            <p>{desc}</p>
            <small>{status}</small>
          </a>
        );
      })}
    </div>
  );
}
function Guides() {
  return (
    <div className="grid tiles">
      {guides.map(([title, intro, , , , img], i) => (
        <a key={title} href={"/resources/" + (i + 1)}>
          <img loading="lazy" src={"/photos/" + img + ".webp"} alt="" />
          <h3>{title}</h3>
          <p>{intro}</p>
        </a>
      ))}
    </div>
  );
}
export function HomeEnd() {
  return (
    <>
      <Steps />
      <Heading title="Acquisition services" href="/services" />
      <Services short />
      <Heading title="Guides for buyers and sellers" href="/resources" />
      <Guides />
    </>
  );
}
const info: Record<string, [string, string, string, string]> = {
  about: [
    "About Dealovr",
    "Dealovr is a U.S. marketplace preview by Firmadeal. Explore how a business runs, compare asking prices and estimate what financing could cost. Sample listings are fictional. Seller listings are shown separately when available.",
    "/how-it-works",
    "How it works",
  ],
  terms: [
    "Preview terms",
    "Offers are indicative. Use sample data on demo listings. Demo submissions are free. If live Stripe checkout is enabled, plans renew until canceled from the Plan page. Publish only listings you have permission to sell. Pausing an ad or marking it sold leaves renewal active until you cancel. Estimates are illustrative. Have qualified advisers review financial, legal and tax matters before a transaction.",
    "/privacy",
    "Privacy",
  ],
  privacy: [
    "Your information",
    "Drafts and demo messages stay in your browser. If you opt in, we remember the campaign code for 7 days and save it with your private draft at checkout. You can uncheck this option on the selling page before checkout. Starting Stripe checkout saves the listing title, summary and price in private storage with your billing reference. Stripe processes payment details. Plan access uses a separate browser cookie that lasts up to a year. Creating a preview link stores the title, price, summary and conversations in private US storage. Anyone with the link sees the preview. Each buyer sees only their own thread with the owner. We count separate browsers per preview. Any email address and offer you add are shared with the owner. Access uses a 30-day browser cookie. Links expire after 7 days and stored data expires automatically. Owners can delete previews and messages sooner. Paid sellers choose when to publish. Published listing details and uploaded photos are public until hidden. Messages, offers and reply emails are visible to the seller and the individual buyer. Listing conversations expire after 90 days of inactivity. Search filters appear in URLs. Hosting may log requests. Maps load from OpenStreetMap.",
    "/dashboard/settings",
    "Open settings",
  ],
  contact: [
    "Contact an owner",
    "Use Message seller on a sample listing to try the local inbox. To reach a real person, open their shared preview link and send a message. Return to Messages in the same browser to check for replies.",
    "/businesses",
    "Choose a business",
  ],
};
export function Extra({ route, name }: { route: string; name: string }) {
  const { data } = useUser(),
    [seller, choose] = useState(false);
  if (["pricing", "valuation", "create-listing", "sell"].includes(route))
    return <Seller route={route} name={name} />;
  if (route === "compare") return <ComparePage />;
  if (["dashboard", "login", "register"].includes(route))
    return <Account tab={name} login={route !== "dashboard"} />;
  if (route === "services")
    return (
      <main className="page wrap">
        <h1>Acquisition services</h1>
        <Services />
        <section id="verification">
          <h2>What verification means</h2>
          <p>
            No demo account or listing has been verified. A confirmed email
            would show inbox access only. Identity and ownership require
            separate checks against identity and business records. Document
            receipt, financial review, proof of funds and a signed NDA each
            require their own evidence.
          </p>
          <p>
            Dealovr does not hold acquisition funds or provide escrow. No
            external verification provider is connected.
          </p>
        </section>
      </main>
    );
  if (route === "how-it-works")
    return (
      <main className="wrap page">
        <h1>How Dealovr works</h1>
        <div className="actions">
          {["Buying", "Selling"].map((l, i) => (
            <button
              key={l}
              className={!!i === seller ? "primary" : "secondary"}
              onClick={() => choose(!!i)}
            >
              {l}
            </button>
          ))}
        </div>
        <Steps seller={seller} />
        <a href={seller ? "/sell" : "/businesses"} className="primary">
          {seller ? "Get my free valuation" : "Browse businesses"}
        </a>
      </main>
    );
  if (route === "resources") {
    const article = guides[+name - 1];
    if (!article)
      return (
        <main className="page wrap">
          <h1>Buying and selling guides</h1>
          <GuideShelf detailed />
          <Guides />
          <Savings />
        </main>
      );
    const [title, intro, body, url, cta, img] = article;
    return (
      <main className="page wrap narrow">
        <h1>{title}</h1>
        <img className="editorial" alt="" src={"/photos/" + img + ".webp"} />
        <p>{intro}</p>
        <p>{body}</p>
        <a className="primary" href={url}>
          {cta}
        </a>
        <p>
          <a
            className="link"
            href="https://www.sba.gov/business-guide/plan-your-business/buy-existing-business-or-franchise"
          >
            U.S. Small Business Administration buyer guide ↗
          </a>
        </p>
        {name === "2" && <Savings />}
      </main>
    );
  }
  const [title, desc, url, cta] = info[route] || [
    "Page not found",
    "Try the marketplace or open your saved businesses.",
    "/businesses",
    "Explore businesses",
  ];
  return (
    <main className="wrap narrow page">
      <IndustryArt industry={data.saved.length ? "Saved" : "Search"} />
      <h1>{title}</h1>
      <p>{desc}</p>
      <a href={url} className="primary">
        {cta}
      </a>
    </main>
  );
}
