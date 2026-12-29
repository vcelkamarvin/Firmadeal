import {
  inventory,
  cityUrl,
  stateUrl,
  slug,
  states,
  groups,
  collections,
} from "../../core/data";
import { publicPages, pageMeta, origin } from "../../core/seo";
import { bySlug, industryPath } from "../../core/industries";
import { notFound, redirect, permanentRedirect } from "next/navigation";
import { headers } from "next/headers";
import { boundedText } from "../../shared/firmadeal-input";
import App, { LocalCatalog } from "../ui";
import { localPages } from "../../core/local-markets";
import LocalMarket from "../local-market";
import Internal from "../internal";
type Props = {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<Record<string, string | string[]>>;
};
export async function generateMetadata({ params, searchParams }: Props) {
  const path = (await params).path || [];
  const [route, name] = path;
  const key = "/" + path.join("/");
  const meta = publicPages.get(key);
  if (meta) {
    const metadata = pageMeta(key, ...meta);
    if (localPages.has(key) && Object.keys(await searchParams).length)
      return { ...metadata, robots: { index: false, follow: true } };
    return metadata;
  }
  const b =
    route === "businesses" ? inventory.find((x) => x.slug === name) : undefined;
  const title = (
    {
      sell: "Sell your business",
      valuation: "Free business valuation",
      businesses: "Businesses for sale",
      pricing: "Seller pricing",
    } as Record<string, string>
  )[route];
  return {
    title: b
      ? b.title + " in " + b.place
      : name
        ? name.replaceAll("-", " ").replace(/\b\w/g, (x) => x.toUpperCase())
        : title ||
          route?.replaceAll("-", " ") ||
          "What’s your business worth? | Free business valuation",
    description: b
      ? b.operation
      : !route
        ? "Estimate your business value, check typical time on market and prepare a private listing draft. Explore the U.S. marketplace."
        : "Explore illustrative U.S. business listings, asking prices and owner earnings on Dealovr.",
    alternates: { canonical: "https://dealovr.vercel.app/" + path.join("/") },
    openGraph: {
      images: ["https://dealovr.vercel.app" + (b?.photos[0] || "/social.png")],
    },
  };
}
export default async function Page({ params, searchParams }: Props) {
  const path = (await params).path || [],
    [route, name, place] = path;
  if ((route === "valuation" || route === "sell") && name && !place) {
    const sector = bySlug(name.replace(/-business$/, ""));
    if (sector) permanentRedirect(industryPath(sector));
    notFound();
  }
  if (route === "admin") {
    const pw = process.env.DEALOVR_ADMIN_PASSWORD;
    const authorization = (await headers()).get("authorization");
    if (
      !pw ||
      authorization !== "Basic " + Buffer.from("admin:" + pw).toString("base64")
    )
      notFound();
    return <Internal name={name || "overview"} />;
  }
  if (route === "businesses-for-sale") {
    const b = inventory.find((x) => slug(x.city) === name);
    if (b) redirect(cityUrl(b));
    const state = Object.keys(states).find((k) => slug(states[k]) === name);
    if (state) redirect(stateUrl(state));
    notFound();
  }
  if (
    path.length > 3 ||
    (place && route !== "categories") ||
    (route &&
      ![
        "preview",
        "businesses",
        "categories",
        "states",
        "cities",
        "collections",
        "new",
        "featured",
        "locations",
        "compare",
        "saved",
        "dashboard",
        "login",
        "register",
        "valuation",
        "create-listing",
        "financing",
        "sell",
        "pricing",
        "resources",
        "how-it-works",
        "services",
        "contact",
        "about",
        "privacy",
        "terms",
      ].includes(route))
  )
    notFound();
  const b =
    route === "businesses" ? inventory.find((b) => b.slug === name) : undefined;
  if (
    (route === "businesses" && name && !b) ||
    (route === "states" &&
      !Object.values(states).some((s) => slug(s) === name)) ||
    (route === "cities" && !localPages.has("/cities/" + name)) ||
    (route === "categories" &&
      name &&
      !groups.some((g) => slug(g) + "-businesses" === name)) ||
    (route === "collections" && !collections.some((x) => slug(x) === name))
  )
    notFound();
  const query = Object.fromEntries(
    Object.entries(await searchParams)
      .filter(([k]) => /^[a-z]{1,14}$/.test(k))
      .map(([k, v]) => [k, boundedText(v, 240)]),
  );
  const key = "/" + path.join("/");
  if (localPages.has(key)) {
    const hasCatalog =
      route === "states" ||
      (route === "cities" && inventory.some((item) => cityUrl(item) === key));
    return (
      <App path={path} query={query}>
        <LocalMarket urlPath={key} hasCatalog={hasCatalog} />
        {hasCatalog && (
          <div id="listings">
            <LocalCatalog path={path} query={query} />
          </div>
        )}
      </App>
    );
  }
  return (
    <>
      {!route && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: "Dealovr",
              url: origin + "/",
              inLanguage: "en-US",
              publisher: {
                "@type": "Organization",
                name: "Dealovr",
                url: origin + "/",
                logo: origin + "/dealovr-mail.png",
              },
            }),
          }}
        />
      )}
      {b && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebPage",
              name: b.title,
              description:
                "Fictional listing for demonstration. " + b.operation,
            }),
          }}
        />
      )}
      <App path={path} query={query} />
    </>
  );
}
