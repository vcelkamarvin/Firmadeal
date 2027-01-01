import { createDecipheriv, createHash } from "node:crypto";
export function openUS(file: Buffer, key?: string) {
  if (!key || !/^[0-9a-f]{64}$/.test(key))
    throw Error("Missing 2027 attachment key");
  const a = createDecipheriv(
    "aes-256-gcm",
    Buffer.from(key, "hex"),
    file.subarray(0, 12),
  );
  a.setAuthTag(file.subarray(12, 28));
  const pdf = Buffer.concat([a.update(file.subarray(28)), a.final()]);
  if (
    createHash("sha256").update(pdf).digest("hex") !==
    "c6fc2aaed2f0c1f44ebf9624384ec064f0568aff7348401d6657a3af515e02fc"
  )
    throw Error("Unexpected edition");
  return pdf;
}

export function usMail(pdf: Buffer) {
  const title = "Your copy of Selling Your Business";
  const copy =
    "Your complete 48-page PDF is attached. Start on page 31 to see why a higher offer can leave you with less cash at closing. Then compare your own offers on page 46.";
  return {
    from: "Dealovr by Firmadeal <noreply@firmadeal.de>",
    attachments: [{ filename: "Selling-Your-Business.pdf", content: pdf }],
    subject: title,
    text: copy + "\n\nDealovr · U.S. seller’s field guide",
    html: `<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0;background:#f4f5ee;padding:24px 12px;color:#123e32;font:17px/1.5 Arial,sans-serif"><div style="max-width:520px;margin:auto;background:white"><div style="background:#123e32;color:#defb76;padding:24px;font:bold 24px Arial">Dealovr</div><div style="padding:26px"><small>U.S. FIELD GUIDE &nbsp; / &nbsp; 48 PAGES</small><h1 style="font:36px/1.08 Georgia">Your copy of <i>Selling Your Business</i></h1><p>${copy}</p><p style="padding:16px;background:#edf2eb">One question to start with<br><b>How much cash do you need on day one?</b></p><p>The Dealovr team</p></div></div></body></html>`,
  };
}

// The current Resend SDK forwards attachment content into JSON. Encode the US
// PDF explicitly so the wire request carries base64, not a Node Buffer object.
export function usMailForResend(pdf: Buffer) {
  const message = usMail(pdf);
  return {
    ...message,
    attachments: message.attachments.map(({filename, content}) => ({
      filename, content: content.toString("base64"), contentType: "application/pdf",
    })),
  };
}
