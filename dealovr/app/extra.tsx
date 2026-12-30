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
  ],
  [
    "Match",
    "Check your saved preferences against sample listings.",
    "/dashboard/settings",
  ],
  [
    "Verify",
    "Identity, ownership and proof of funds require independent review.",
    "/services#verification",
  ],
  [
    "Vault",
    "Try a sample confidentiality agreement and access request.",
    "/dashboard/documents",
  ],
  [
    "Finance",
    "Model purchase costs and debt payments. No lending or preapproval.",
    "/financing",
  ],
  [
    "Closing",
    "Review the steps from an offer to handover. Escrow coordination is not available.",
    "/how-it-works",
  ],
  ["Diligence", "Explore what to ask before buying.", "/resources"],
  [
    "Alerts",
    "Save a search to run again. Email alerts are off.",
    "/dashboard/searches",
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
      {services.slice(0, short ? 4 : 8).map(([name, desc, url], i) => {
        const Icon = icons[i];
        return (
          <a key={name} href={url}>
            <Icon />
            <h3>{name}</h3>
            <p>{desc}</p>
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
    "Dealovr is a U.S. business marketplace by Firmadeal. Owners can list a business and talk directly with buyers. Sample listings are fictional and separate from seller listings.",
    "/how-it-works",
    "How it works",
  ],
  terms: [
    "Terms of use",
    "Offers are indicative. Inquiries on sample listings go to the Dealovr team to help you find similar businesses. Paid plans renew until canceled from the Plan page. Publish only listings you have permission to sell. Pausing an ad or marking it sold leaves renewal active until you cancel. Estimates are illustrative. Have qualified advisers review financial, legal and tax matters before a transaction.",
    "/privacy",
    "Privacy",
  ],
  privacy: [
    "Your information",
    "Drafts stay in your browser. We send inquiries about similar businesses, including your email and optional budget, to the Dealovr team through Resend. A copy stays on this device. Starting Stripe checkout saves the listing title, summary and price in private storage with your billing reference. Stripe processes payment details. Plan access uses a separate browser cookie that lasts up to a year. Creating a preview link stores the title, price, summary and conversations in private US storage. Anyone with the link sees the preview. Each buyer sees only their own thread with the owner. We count separate browsers per preview. Any email address and offer you add are shared with the owner. Access uses a 30-day browser cookie. Links expire after 7 days and stored data expires automatically. Owners can delete previews and messages sooner. Paid sellers choose when to publish. Published listing details and uploaded photos are public until hidden. Messages, offers and reply emails are visible to the seller and the individual buyer. We use Resend to send conversation alerts to the seller’s Stripe checkout email or optional preview address and to the buyer’s reply email. Emails include the listing name, a short message preview and any new offer amount. Listing conversations expire after 90 days of inactivity. Search filters appear in URLs. Hosting may log requests. Maps load from OpenStreetMap.",
    "/dashboard/settings",
    "Open settings",
  ],
  contact: [
    "Contact an owner",
    "Message an owner from their published listing or private preview link. Inquiries on sample listings go to the Dealovr team to help you find similar businesses. Return to Messages in the same browser to check for replies.",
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
      <main className="page wrap serviceDirectory">
        <h1>Acquisition services</h1>
        <Services />
        <section id="verification">
          <h2>What verification means</h2>
          <p>
            Sample listings are fictional. A confirmed email would show inbox
            access only. Identity and ownership require separate checks against
            identity and business records. Document receipt, financial review,
            proof of funds and a signed NDA each require their own evidence.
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
      <main className="wrap page dealSteps">
        <h1>How <em>Dealovr works</em></h1>
        <div className="actions">
          {["Buying", "Selling"].map((l, i) => (
            <button
              key={l}
              className={!!i === seller ? "primary" : "secondary"}
              aria-pressed={!!i === seller}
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
        <main className="page wrap readingRoom">
          <h1>Buying and selling <em>guides</em></h1>
          <Guides />
          <Savings />
        </main>
      );
    const [title, intro, body, url, cta, img] = article;
    return (
      <main className="page wrap narrow readingRoom">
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
    <main className="wrap narrow page readingRoom">
      <IndustryArt industry={data.saved.length ? "Saved" : "Search"} />
      <h1>{title}</h1>
      <p>{desc}</p>
      <a href={url} className="primary">
        {cta}
      </a>
    </main>
  );
}
