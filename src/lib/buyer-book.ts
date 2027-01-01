import "server-only";
import { createHash, createDecipheriv } from "node:crypto";
import { data as deData } from "./buyer-de";
import { data as usData } from "./buyer-us";

// Encrypted PDF is bundled server-side. Do not expose plaintext, key or shared static URLs.
export function buyerPDF(us: boolean) {
  const key = us ? process.env.FD_BUYER_US_V2 : process.env.FD_BUYER_GUIDES_V1;
  if (!key || !/^[0-9a-f]{64}$/.test(key))
    throw new Error("Book storage unavailable");
  const input = Buffer.from(us ? usData : deData, "base64");
  const dec = createDecipheriv(
    "aes-256-gcm",
    Buffer.from(key, "hex"),
    input.subarray(0, 12),
  );
  dec.setAAD(Buffer.from(us ? "buyer-v2:us" : "buyer-v1:de"));
  dec.setAuthTag(input.subarray(12, 28));
  const pdf = Buffer.concat([dec.update(input.subarray(28)), dec.final()]);
  const digest = us
    ? "56f97b3c22673b7a5d085650d952362d62ffc53620a94c8dbd01866f9551943b"
    : "494d8a7545f7325c55561e738e3ed37487e25d90fb15f57f4c7473b734480bb2";
  if (createHash("sha256").update(pdf).digest("hex") !== digest)
    throw new Error("Invalid edition");
  return pdf;
}

export function buyerFileName(us: boolean) {
  return us
    ? "Dealovr-How-to-Buy-a-Profitable-Small-Business.pdf"
    : "Ein-profitables-Unternehmen-kaufen.pdf";
}

export function buyerMail(us: boolean, pdf: Buffer) {
  const title = us
    ? "How to Buy a Profitable Small Business"
    : "Ein profitables Unternehmen kaufen";
  const brand = us ? "Dealovr" : "Firmadeal";
  const intro = us
    ? "Your complete 48-page guide is attached. Start on page 12 to separate documented earnings from a seller’s asking price. Then check the cash left after loan payments on page 23."
    : "Im Anhang finden Sie alle 48 Seiten. Auf Seite 12 prüfen Sie den Unternehmerlohn. Auf Seite 38 sehen Sie, ob der Betrieb seine Kreditraten auch bei sinkenden Erträgen noch zahlen kann.";
  const cta = us ? "Explore the US marketplace" : "Unternehmen ansehen";
  const url = us
    ? "https://dealovr.vercel.app/businesses"
    : "https://www.firmadeal.de/listings";
  const legal = "https://www.firmadeal.de";
  const note = us
    ? "One requested PDF. No subscription."
    : "Einmaliger PDF-Versand. Kein Abonnement.";
  return {
    from:
      (us ? "Dealovr by Firmadeal" : "Firmadeal") + " <noreply@firmadeal.de>",
    attachments: [
      { filename: buyerFileName(us), content: pdf.toString("base64") },
    ],
    subject: (us ? "Your buyer guide · " : "Ihr Kaufleitfaden · ") + title,
    text: [
      title,
      intro,
      cta + " · " + url,
      note,
      legal + "/impressum",
      legal + "/datenschutz",
    ].join("\n\n"),
    html: `<!DOCTYPE html><html lang="${us ? "en-US" : "de"}"><body style="margin:0;background:#f8f6ef;color:#1b332d;font:16px/1.6 Arial,sans-serif"><table role="presentation" width="100%"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="100%" style="max-width:560px;background:#fff"><tr><td style="padding:20px 28px;background:#153f34;color:white;font-size:23px"><b>${brand}</b></td></tr><tr><td style="padding:28px"><h1 style="font:34px/1.1 Georgia,serif">${title}</h1><p>${intro}</p><p style="padding:16px 0"><a style="display:inline-block;background:#153f34;color:white;text-decoration:none;padding:12px 20px" href="${url}">${cta} →</a></p><p style="font-size:13px">${note}<br><a href="${legal}/impressum">Impressum</a> · <a href="${legal}/datenschutz">${us ? "Privacy" : "Datenschutz"}</a></p></td></tr></table></td></tr></table></body></html>`,
  };
}
