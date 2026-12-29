import { NextRequest } from "next/server";
import { handleInquiries } from "../../../core/inquiries";
import { configuration } from "../../../core/billing";
import { market } from "../../../core/publishing";
export function POST(req: NextRequest) {
  return handleInquiries(
    req,
    undefined,
    async (id) => (await market(configuration(), id, req))[0],
  );
}
