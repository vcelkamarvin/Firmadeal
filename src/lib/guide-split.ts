import { randomInt } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
export function guideSplit(req: NextRequest, market: "de" | "us") {
  const key = "guide-test-" + market + "-48";
  const saved = req.cookies.get(key)?.value;
  const arm =
    saved === "paid" || saved === "free"
      ? saved
      : randomInt(2)
        ? "paid"
        : "free";
  const base = market === "us" ? "/us/seller-guide" : "/ebook";
  const url =
    base + (arm === "paid" ? "" : market === "us" ? "/free" : "/kostenlos");
  const res = new NextResponse(null, {
    status: 302,
    headers: {
      Location: url,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
  res.cookies.set(key, arm, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: base,
    maxAge: 86400 * 30,
  });
  return res;
}
