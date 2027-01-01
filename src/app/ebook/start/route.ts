import { NextRequest } from "next/server";
import { guideSplit } from "@/lib/guide-split";
export const dynamic = "force-dynamic";
export function GET(req: NextRequest) {
  return guideSplit(req, "de");
}
