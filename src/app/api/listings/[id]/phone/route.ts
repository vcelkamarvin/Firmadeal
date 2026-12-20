import { NextResponse } from "next/server";

// Contact is mediated through the authenticated inbox.
export function GET() {
  return NextResponse.json({ phone: null }, { status: 404 });
}
