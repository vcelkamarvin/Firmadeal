import { readFile } from "node:fs/promises";
import { openEdition } from "@/lib/de48";
import { openUS } from "@/lib/us48";
// Both editions are free. This demo makes no charge and never records a sale.
export async function POST(req: Request) {
  if (
    req.headers.get("origin") !== "https://www.firmadeal.de" ||
    !req.headers
      .get("content-type")
      ?.startsWith("application/x-www-form-urlencoded") ||
    Number(req.headers.get("content-length")) > 256
  )
    return new Response(null, { status: 403 });
  const f = new URLSearchParams(await req.text()),
    market = f.get("market");
  if (f.get("demo") !== "confirmed" || (market !== "de" && market !== "us"))
    return new Response(null, { status: 400 });
  try {
    const us = market === "us";
    const pdf = (us ? openUS : openEdition)(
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
          (us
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
