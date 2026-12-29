import { NextRequest, NextResponse } from "next/server";
import { configuration } from "../../../core/billing";
import { market, media, validId } from "../../../core/publishing";
export const dynamic = "force-dynamic";
export async function GET(req: NextRequest) {
  const query = req.nextUrl.searchParams,
    id = query.get("id"),
    image = query.get("photo"),
    config = configuration();
  const headers = { "Cache-Control": "private, no-store" };
  const missing = () => new NextResponse(null, { status: 404, headers });
  if (
    (id !== null && !validId(id)) ||
    (image !== null && (!id || !validId(image)))
  )
    return missing();
  try {
    const listings = await market(config, id ?? undefined);
    if (id) {
      if (!config || !listings.length) return missing();
      const card = listings[0].card;
      if (image) {
        const stream = await media(config, card, image);
        return stream
          ? new NextResponse(stream, {
              headers: {
                ...headers,
                "Content-Type": "image/webp",
                "X-Content-Type-Options": "nosniff",
              },
            })
          : missing();
      }
      return NextResponse.json(card, { headers });
    }
    return NextResponse.json(
      listings.map(({ card }) => ({
        ...card,
        photos: card.photos.slice(0, 1),
        details: {},
        summary: card.summary.slice(0, 200),
      })),
      { headers },
    );
  } catch {
    return NextResponse.json(
      { error: "Listings unavailable." },
      { status: 503, headers },
    );
  }
}
