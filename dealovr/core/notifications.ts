import { randomUUID } from "node:crypto";

export type Notice = {
  kind: "message" | "offer" | "reply" | "interest";
  title: string;
  text: string;
  price?: number;
  offer?: number;
  replyTo?: string;
  requestId?: string;
  to: string;
  listing?: string;
  conversation?: number;
};

// A single mailbox only. Never accept display names, lists or header characters.
export function mailbox(value: unknown): string {
  if (typeof value !== "string" || value.length > 254 || /[\r\n]/.test(value))
    return "";
  const address = value.trim();
  const [local, domain, extra] = address.split("@");
  if (
    extra !== undefined ||
    !local ||
    !domain ||
    local.length > 64 ||
    !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(local) ||
    /(^\.|\.\.|\.$)/.test(local) ||
    !domain.includes(".") ||
    domain
      .split(".")
      .some((part) => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(part))
  )
    return "";
  return address;
}

export function mailSettings() {
  const key = process.env.RESEND_API_KEY?.trim();
  const from = mailbox(
    process.env.DEALOVR_EMAIL_FROM ?? "notifications@firmadeal.de",
  );
  if (key && from) return { key, from };
}

const base = "https://dealovr.vercel.app";
const money = (value: number) => "$" + value.toLocaleString("en-US");
const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

// Inboxes can be unverified. Keep snippets short and strip contact details,
// URLs and control characters. Only the server builds action links.
function snippet(value: string, limit: number) {
  const clean = value
    .normalize("NFKC")
    .replace(/[\p{Cc}\p{Cf}]/gu, " ")
    .replace(
      /\S+@\S+|(?:https?:\/\/|www\.)\S+|\b[\p{L}\d-]+(?:\.[\p{L}\d-]+)*\.[\p{L}]{2,}\b\S*/giu,
      "[link hidden]",
    )
    .replace(/\+?\d[\d ()-]{6,}\d/g, "[number hidden]")
    .replace(/\s+/g, " ")
    .trim();
  const chars = Array.from(clean);
  return chars.length <= limit
    ? clean
    : chars.slice(0, limit).join("").trimEnd() + "…";
}

export function renderNotice(event: Notice) {
  const team = event.kind === "interest";
  const reply = event.kind === "reply";
  const bid = event.kind === "offer";
  const amount =
    (team || bid) &&
    event.offer &&
    Number.isSafeInteger(event.offer) &&
    event.offer > 0
      ? money(event.offer)
      : "";
  const title = snippet(event.title, 100) || "Business listing";
  const quote = snippet(event.text, team ? 2100 : 180);
  const subject =
    (team
      ? "Buyer interest in a similar business"
      : bid
        ? "New offer"
        : reply
          ? "The seller replied"
          : "New buyer message") +
    " · " +
    snippet(title, 65);
  const heading = team
    ? "A buyer wants a similar business"
    : bid
      ? "You have a new offer"
      : reply
        ? "The seller replied"
        : "A buyer sent you a message";
  const label = team
    ? "Buyer lead"
    : bid
      ? "New offer"
      : reply
        ? "Seller reply"
        : "New inquiry";
  const action = team
    ? "Reply by email"
    : bid
      ? "Review offer & reply"
      : reply
        ? "Reply to seller"
        : "Reply to buyer";
  const selector =
    !reply &&
    Number.isSafeInteger(event.conversation) &&
    Number(event.conversation) > 0
      ? "?conversation=" + event.conversation
      : "";
  const live = event.listing && /^[a-f0-9]{64}$/.test(event.listing);
  const contact = team ? mailbox(event.replyTo) : "";
  const link = contact
    ? "mailto:" + contact.replace(/[%#?&]/g, encodeURIComponent)
    : base +
      (live
        ? "/listing/" + event.listing + selector + "#messages"
        : "/dashboard/messages");
  const help = team
    ? "This buyer contacted Dealovr about a sample listing. Their budget is for a similar business."
    : "Open Dealovr in the browser you used for this conversation.";
  const from = reply ? "Seller" : "Buyer";
  const price =
    event.price && Number.isSafeInteger(event.price) && event.price > 0
      ? money(event.price)
      : "";
  const amountLabel = team ? "Buyer budget" : "Non-binding offer";
  const priceLabel = team ? "Sample price" : "Asking price";
  const preheader = team
    ? "A buyer shared what they’re looking for."
    : bid
      ? "See the amount and the buyer’s terms."
      : reply
        ? "Read their answer and continue the conversation."
        : "Read their question and reply in Dealovr.";
  const disclaimer = team
    ? "The buyer provided this address. Verify it before sharing private information."
    : "This is a Dealovr notification. If you don’t recognize this activity, you can ignore this email.";
  const safe = escapeHtml;
  return {
    subject,
    text: [
      "Dealovr",
      heading,
      title,
      amount && amountLabel + " · " + amount,
      price && priceLabel + " · " + price,
      from + " · " + quote,
      contact,
      action,
      link,
      help,
      disclaimer,
    ]
      .filter(Boolean)
      .join("\n\n"),
    html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light">
    <style>@media only screen and (max-width:480px){.shell{padding:10px 6px!important}.pad{padding-left:20px!important;padding-right:20px!important}.headline{font-size:27px!important;line-height:32px!important}.logo{width:125px!important;height:auto!important}.tag{font-size:11px!important}.amount{font-size:28px!important}}</style></head>
    <body style="margin:0;background:#f1f5f2;font-family:Arial,Helvetica,sans-serif;color:#102f28">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0">${preheader}</div>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" bgcolor="#f1f5f2"><tr><td class="shell" align="center" style="padding:32px 12px">
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" bgcolor="#ffffff" style="width:100%;max-width:566px;border-radius:20px;border:1px solid #dfe9e2;table-layout:fixed">
    <tr><td class="pad" style="padding:25px 32px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
    <td><img class="logo" width="146" height="34" src="${base}/dealovr-mail.png" alt="Dealovr" style="display:block;color:#093e34;font-size:23px;font-weight:bold"></td>
    <td align="right"><span class="tag" style="display:inline-block;background:#ebf6ea;color:#105a40;font-size:13px;font-weight:bold;border-radius:20px;padding:8px 12px">${label}</span></td></tr></table></td></tr>
    <tr><td class="pad" bgcolor="#093d32" style="padding:27px 32px 28px;color:#ffffff;word-break:break-word">
    <h1 class="headline" style="margin:0;font:700 33px/39px Arial,sans-serif;letter-spacing:-1px">${heading}</h1>
    <p style="font:italic 24px/30px Georgia,serif;color:#dcf7ac;margin:7px 0 0">${safe(title)}</p>
    ${
      amount
        ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:22px;border-top:1px solid #386659"><tr>
      <td style="padding-top:17px;color:#c6ddd4;font-size:13px">${amountLabel}<br><b class="amount" style="display:inline-block;margin-top:5px;font-size:34px;letter-spacing:-1px;color:#fff">${amount}</b></td>
      ${price ? `<td align="right" style="padding-top:17px;color:#c6ddd4;font-size:13px">${priceLabel}<br><b style="display:inline-block;margin-top:9px;font-size:20px;color:#fff">${price}</b></td>` : ""}
    </tr></table>`
        : ""
    }
    </td></tr>
    <tr><td class="pad" style="padding:26px 32px 23px">
    <p style="margin:0 0 10px;font-size:14px;font-weight:700;color:#376558">${from}’s message</p>
    <div style="background:#f4f8f5;border-left:3px solid #53ae80;border-radius:0 12px 12px 0;padding:16px 18px;font-size:17px;line-height:26px;word-break:break-word;color:#142e28">${safe(quote)}</div>
    ${contact ? `<p style="font-size:15px;word-break:break-all">${safe(contact)}</p>` : ""}
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin-top:24px"><tr><td bgcolor="#0b503e" align="center" style="border-radius:11px"><a style="display:block;padding:17px 8px;font:bold 17px/21px Arial,sans-serif;color:#fff;text-decoration:none" href="${safe(link)}">${safe(action)} &nbsp;→</a></td></tr></table>
    <p style="margin:14px 0 0;text-align:center;font-size:13px;line-height:19px;color:#51665e">${help}</p>
    </td></tr>
    <tr><td class="pad" style="border-top:1px solid #e6ece9;padding:18px 32px;font-size:12px;line-height:18px;color:#62766e">${disclaimer}</td></tr>
    </table></td></tr></table></body></html>`,
  };
}

export async function sendNotice(
  event: Notice,
  settings = mailSettings(),
  send = fetch,
) {
  const to = mailbox(event.to);
  if (
    !settings ||
    !to ||
    /@(?:example\.(?:com|org|net)|[^@]+\.(?:invalid|test|localhost|example))$/i.test(
      to,
    )
  )
    return false;
  const body = JSON.stringify({
    from: "Dealovr <" + settings.from + ">",
    to: [to],
    ...(event.kind === "interest" && mailbox(event.replyTo)
      ? { reply_to: mailbox(event.replyTo) }
      : {}),
    ...renderNotice(event),
  });
  const headers = {
    Authorization: "Bearer " + settings.key,
    "Content-Type": "application/json",
    "Idempotency-Key":
      event.kind === "interest" && event.requestId
        ? "dealovr/interest/" + event.requestId
        : "dealovr/" + randomUUID(),
  };
  let status = 0;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await send("https://api.resend.com/emails", {
        method: "POST",
        headers,
        body,
        signal: AbortSignal.timeout(4500),
        redirect: "error",
      });
      status = response.status;
      if (response.ok) return true;
      if (status < 500 && ![408, 409, 429].includes(status)) break;
    } catch {
      status = 0;
    }
    if (attempt < 2)
      await new Promise((resolve) => setTimeout(resolve, 600 * 2 ** attempt));
  }
  console.error("Dealovr email delivery failed", event.kind, status);
  return false;
}
