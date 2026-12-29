import { NextRequest } from "next/server";
import { handleInquiries } from "../../../core/inquiries";

export function POST(req: NextRequest) {
  return handleInquiries(req);
}
