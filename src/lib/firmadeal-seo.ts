export const siteOrigin = "https://www.firmadeal.de";
export const siteShareImage = `${siteOrigin}/opengraph-image`;

export function canIndexSite() {
  return process.env.VERCEL_ENV === "production";
}

export function validSeoDate(value: string | null | undefined) {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

export function breadcrumbSchema(items: ReadonlyArray<readonly [name: string, pathname: string]>) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map(([name, pathname], index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      item: new URL(pathname, siteOrigin).href,
    })),
  };
}

export function seoJsonLd(value: object) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
