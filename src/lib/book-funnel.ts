import { createHash } from "node:crypto";

export function parseLead(data: Record<string, unknown>) {
  const email =
    typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
  if (
    data.action !== "request" ||
    data.website ||
    typeof data.seller !== "boolean" ||
    (data.variant !== "free" && data.variant !== "paid") ||
    email.length > 254 ||
    !/^[^\s@,;<>]+@[^\s@,;<>]+\.[a-z]{2,}$/i.test(email)
  )
    return null;
  return { variant: String(data.variant), email, seller: data.seller };
}
export const digest = (text: string) =>
  createHash("sha256").update(text).digest("hex");
export function bookMail(token: string | null, pdf?: Buffer) {
  const from = "Firmadeal <noreply@firmadeal.de>";
  const footer =
    "\n\nFirmadeal · https://www.firmadeal.de/impressum · https://www.firmadeal.de/datenschutz";
  if (token)
    return {
      from,
      subject: "Bitte bestätigen Sie Ihre Vormerkung",
      text:
        "Sie möchten wissen, wann unser E-Book „Unternehmensverkauf & Nachfolge“ erscheint? Bitte bestätigen Sie Ihre Vormerkung innerhalb von 48 Stunden im nächsten Schritt. Es entstehen keine Kosten.\n\nhttps://www.firmadeal.de/ebook/freigabe#" +
        token +
        "\n\nFalls Sie dies nicht angefordert haben, ignorieren Sie diese Nachricht." +
        footer,
    };
  if (!pdf?.length) throw Error("PDF missing");
  return {
    from,
    subject: "Ihr Kurzratgeber „Firma verkaufen“",
    text:
      "Guten Tag,\n\nim Anhang finden Sie Ihre drei Arbeitsblätter. Beginnen Sie mit dem Kurzprofil auf Seite 1. Was soll ein Käufer über Ihren Betrieb wissen, bevor Sie den Namen nennen?\n\nIhr Team von Firmadeal" +
      footer,
    attachments: [{ filename: "Firma-verkaufen.pdf", content: pdf }],
  };
}
