import { forwardMeta } from "@/lib/meta/server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export function POST(req: Request) {
  return forwardMeta(req, process.env);
}
