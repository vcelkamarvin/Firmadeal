import { randomUUID } from "node:crypto";

export type Notice = {
  kind: "message" | "offer" | "reply";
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

const subjects = {
  offer: "A buyer made an offer",
  message: "A buyer sent you a message",
  reply: "The seller replied to your message",
};

export function mailSettings() {
  const key = process.env.RESEND_API_KEY?.trim();
  const from = mailbox(
    process.env.DEALOVR_EMAIL_FROM ?? "notifications@firmadeal.de",
  );
  if (key && from) return { key, from };
}

// Addresses on inquiries are not verified. Do not include private preview
// links, free text, prices, contact details or authentication tokens in mail.
export function renderNotice(event: Notice) {
  const subject = subjects[event.kind];
  const action = event.kind === "offer" ? "Review offer" : "Read message";
  const selector =
    event.kind !== "reply" &&
    Number.isSafeInteger(event.conversation) &&
    Number(event.conversation) > 0
      ? "?conversation=" + event.conversation
      : "";
  const link =
    "https://dealovr.vercel.app" +
    (event.listing && /^[a-f0-9]{64}$/.test(event.listing)
      ? "/listing/" + event.listing + selector + "#messages"
      : "/dashboard/messages");
  const help =
    "Open Dealovr in the browser you used for this conversation. For privacy, messages and offer details stay in your inbox.";
  const footer =
    "This is an automatic notification. Please reply in Dealovr. If you don’t recognize this activity, ignore this email.";
  return {
    subject: subject + " · Dealovr",
    text: [subject, help, action, link, footer].join("\n\n"),
    html: `<!doctype html><html lang="en"><body style="margin:0;background:#f2f6f3;font-family:Arial,sans-serif;color:#142d26">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 12px">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:white;border-radius:16px">
      <tr><td style="padding:28px 28px 0;font-size:23px;font-weight:bold;color:#0c4c3d">Dealovr</td></tr>
      <tr><td style="padding:24px 28px 8px;font-size:25px;font-weight:bold">${subject}</td></tr>
      <tr><td style="padding:6px 28px 22px;line-height:24px">${help}</td></tr>
      <tr><td style="padding:0 28px 28px"><a href="${link}" style="display:inline-block;background:#0c4c3d;border-radius:9px;color:white;font-weight:bold;text-decoration:none;padding:15px 22px">${action} &rarr;</a></td></tr>
      <tr><td style="border-top:1px solid #e6ece9;padding:20px 28px;font-size:13px;line-height:20px;color:#51665e">${footer}</td></tr>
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
    ...renderNotice(event),
  });
  const headers = {
    Authorization: "Bearer " + settings.key,
    "Content-Type": "application/json",
    "Idempotency-Key": "dealovr/" + randomUUID(),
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
