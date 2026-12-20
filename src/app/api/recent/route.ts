import { db, reply } from "@/lib/sellerServer";
import { CATEGORIES, REGIONS_BY_COUNTRY } from "@/lib/types";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const { data, error } = await db().rpc("recent_offers");
    if (error || !Array.isArray(data)) return reply({}, 503);
    const items = [];
    for (const {
      id,
      category,
      region,
      country,
      published_at,
      asking_price,
    } of data.slice(0, 3)) {
      if (
        !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id) ||
        !CATEGORIES.includes(category) ||
        !Object.hasOwn(REGIONS_BY_COUNTRY, country) ||
        !REGIONS_BY_COUNTRY[country].includes(region) ||
        !(Date.parse(published_at) <= Date.now())
      )
        continue;
      const price =
        Number.isSafeInteger(asking_price) && asking_price > 0
          ? asking_price
          : null;
      items.push({
        id,
        category,
        region,
        country,
        city: region,
        title: category + " in " + region,
        created_at: new Date(published_at).toISOString(),
        asking_price: price,
        price_confidential: !price,
      });
    }
    return reply({ items });
  } catch {
    return reply({}, 503);
  }
}
