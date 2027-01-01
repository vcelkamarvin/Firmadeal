import { session } from "@/lib/guide-checkout";
import { handlePremium } from "@/components/guide-premium/server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  return handlePremium(req, session);
}
