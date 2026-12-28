import { config } from "@/lib/firmadeal-ebook";
import { randomInt } from "node:crypto";
export const dynamic = "force-dynamic";
export function GET() {
  return new Response(null, {
    status: 302,
    headers: {
      Location:
        !config()?.checkoutEnabled || randomInt(2)
          ? "/ebook/kostenlos"
          : "/ebook",
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
