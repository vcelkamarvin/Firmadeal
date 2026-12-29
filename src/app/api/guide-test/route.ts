import { readFile } from "node:fs/promises";
import { openEdition } from "@/lib/de48";
import { openUS } from "@/lib/us48";
import { buyerPDF, buyerFileName } from "@/lib/buyer-book";
import { session } from "@/lib/guide-checkout";
import { testMeasurement } from "@/lib/meta/server";
const json = (data: object, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
export async function POST(req: Request) {
  if (
    req.headers.get("origin") !== "https://www.firmadeal.de" ||
    !req.headers
      .get("content-type")
      ?.startsWith("application/x-www-form-urlencoded") ||
    Number(req.headers.get("content-length")) > 768
  )
    return new Response(null, { status: 403 });
  const f = new URLSearchParams(await req.text()),
    market = f.get("market");
  const action = f.get("action"),
    nonce = f.get("nonce") || "",
    receipt = f.get("receipt") || "";
  if (
    (market !== "de" &&
      market !== "us" &&
      market !== "buyer-us" &&
      market !== "buyer-de") ||
    !/^[a-f0-9]{64}$/.test(nonce) ||
    !action ||
    !["start", "status", "download"].includes(action)
  )
    return json({}, 400);
  if (
    action !== "start" &&
    !/^cs_test_[a-zA-Z0-9]{10,150}\.[a-f0-9]{64}$/.test(receipt)
  )
    return json({}, 403);
  try {
    if (action === "start") {
      if (market === "buyer-us" || market === "buyer-de")
        await buyerPDF(market === "buyer-us");
      const started = await session(market, nonce);
      return json({ ...started, measurement: started.receipt ? testMeasurement(req, market, "GuideTestCheckoutOpened", started.receipt) : undefined });
    }
    const checked = await session(market, nonce, receipt);
    if (action === "status") return json({ paid: checked.paid === true, measurement: checked.paid === true ? testMeasurement(req, market, "GuideTestPaymentConfirmed", receipt) : undefined });
    if (!checked.paid) return json({}, 403);
    const us = market === "us" || market === "buyer-us";
    const buyer = market === "buyer-us" || market === "buyer-de";
    const pdf = buyer
      ? await buyerPDF(us)
      : (us ? openUS : openEdition)(
          await readFile(
            process.cwd() + "/src/lib/" + (us ? "us48" : "de48") + ".bin",
          ),
          process.env.FD_GUIDE_DE48_V1,
        );
    let pos = 0;
    const stream = new ReadableStream({
      pull(controller) {
        if (pos >= pdf.length) {
          controller.close();
          return;
        }
        controller.enqueue(new Uint8Array(pdf.subarray(pos, pos + 65536)));
        pos += 65536;
      },
    });
    return new Response(stream, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition":
          'attachment; filename="' +
          (buyer
            ? buyerFileName(us)
            : us
              ? "Selling-Your-Business.pdf"
              : "Firmadeal-Unternehmensverkauf-2027.pdf") +
          '"',
        "X-Robots-Tag": "noindex, noarchive",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("PDF unavailable", { status: 503 });
  }
}
