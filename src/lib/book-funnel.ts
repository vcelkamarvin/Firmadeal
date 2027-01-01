import { createHash } from "node:crypto";

export function parseLead(data: Record<string, unknown>) {
  const email =
    typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
  if (
    data.action !== "request" ||
    data.website ||
    data.variant !== "free" ||
    email.length > 254 ||
    !/^[^\s@,;<>]+@[^\s@,;<>]+\.[a-z]{2,}$/i.test(email)
  )
    return null;
  return { variant: "free", email, seller: false };
}
export const digest = (text: string) =>
  createHash("sha256").update(text).digest("hex");
const site = "https://www.firmadeal.de";
const file = site + "/unternehmenswert";
export function bookMail(pdf: Buffer) {
  if (!pdf?.length) throw Error("PDF missing");
  return {
    from: "Firmadeal <noreply@firmadeal.de>",
    subject: "Ihr E-Book „Unternehmensverkauf & Nachfolge“",
    text: `Guten Tag,\n\nim Anhang finden Sie alle 48 Seiten der Kompaktausgabe 2027.\n\nFirmenwert schätzen: ${file}\n\nBeginnen Sie auf Seite 3. Prüfen Sie, wie gut Ihr Betrieb auf die Übergabe vorbereitet ist.\n\nIhr Team von Firmadeal\n\nImpressum: ${site}/impressum · Datenschutz: ${site}/datenschutz`,
    html: `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Firma verkaufen</title></head>
<body style="margin:0;background:#f1eee6;font:16px Arial,Helvetica,sans-serif;color:#211e18">
<div style="display:none;max-height:0;overflow:hidden">Alle 48 Seiten finden Sie im Anhang.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#f1eee6"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fffdf7;border:1px solid #e1dac9">
<tr><td bgcolor="#1c1a17" style="padding:24px 26px;color:#edcf91;font:700 19px Georgia,serif;letter-spacing:2px">FIRMADEAL</td></tr>
<tr><td style="padding:33px 26px 26px">
<p style="margin:0 0 15px;color:#81602d;font:bold 11px Arial,sans-serif;letter-spacing:1.6px">KOMPAKTAUSGABE 2027 &nbsp; / &nbsp; 48 SEITEN</p>
<h1 style="font:normal 37px/1.12 Georgia,serif;letter-spacing:-1px;margin:0 0 18px">Firma <i style="color:#866126">verkaufen.</i></h1>
<p style="margin:0 0 23px;font:16px/1.55 Arial,sans-serif">Im Anhang finden Sie Ihr vollständiges E-Book. Auf 48 Seiten erfahren Sie, wie Sie den Preis einschätzen, Käufer prüfen und Angebote vergleichen.</p>
<table role="presentation" cellpadding="0" cellspacing="0" width="100%"><tr><td align="center" bgcolor="#1c1a17" style="border-radius:8px"><a href="${file}" style="display:block;padding:17px 10px;color:#f6dca5;font:bold 16px Arial,sans-serif;text-decoration:none">Firmenwert schätzen &nbsp; →</a></td></tr></table>
<p style="margin:11px 0 26px;color:#665d50;text-align:center;font:13px/1.4 Arial,sans-serif">Kostenlos und ohne Anmeldung.</p>
<div style="border-top:1px solid #dcd5c7;padding-top:22px"><p style="font:italic 22px/1.3 Georgia,serif;margin:0 0 8px">Beginnen Sie auf Seite 3.</p>
<p style="margin:0 0 23px;font:16px/1.55 Arial,sans-serif">Prüfen Sie, wie gut Ihr Betrieb auf die Übergabe vorbereitet ist.</p></div>
<p style="margin:0;font:15px Arial,sans-serif">Ihr Team von <b>Firmadeal</b></p></td></tr>
<tr><td style="padding:20px 26px;border-top:1px solid #e1dac9;font:12px/1.7 Arial,sans-serif;color:#665d50">Firmadeal Research &nbsp; · &nbsp; <a style="color:#665d50" href="${site}/impressum">Impressum</a> &nbsp; · &nbsp; <a style="color:#665d50" href="${site}/datenschutz">Datenschutz</a></td></tr>
</table></td></tr></table></body></html>`,
    attachments: [{ filename: "Firmadeal-Unternehmensverkauf-2027.pdf", content: pdf }],
  };
}
