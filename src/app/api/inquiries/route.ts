import { NextResponse } from "next/server";

// Retired endpoint for clients that cached a previous listing page.
export function POST() {
  return NextResponse.json({error:"Bitte melden Sie sich an und senden Sie Ihre Anfrage über das Inserat."}, {status:410});
}
