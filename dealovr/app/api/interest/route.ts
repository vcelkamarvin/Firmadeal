import { NextRequest } from "next/server";
import { handleInterest } from "../../../core/interest";
export const runtime = "nodejs";
export const maxDuration = 30;
export function POST(req: NextRequest) {
  return handleInterest(req);
}
