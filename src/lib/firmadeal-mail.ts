const site = "https://www.firmadeal.de";
const escape = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;")
  .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

export const inboxUrl = site + "/konto?bereich=nachrichten";

type Message = {
  heading: string;
  detail: string;
  offer?: string;
  message?: string;
  contacts?: string[];
  action: string;
  href: string;
  note?: string;
  listingUrl?: string;
};

// Use the site's text wordmark so it survives image blocking in mail clients.
export function brandedMail({heading, detail, offer, message, contacts, action, href, note, listingUrl}: Message) {
  const block = (value: string) => escape(value).replace(/\r?\n/g, "<br>");
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <style>@media(max-width:480px){.pad{padding:22px!important}.shell{padding:10px 6px!important}h1{font-size:29px!important;line-height:34px!important}}</style></head>
  <body style="margin:0;background:#f2f6f4;color:#142922;font:16px/1.5 Arial,sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td class="shell" align="center" style="padding:32px 12px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border:1px solid #dfe9e3;border-radius:20px;overflow:hidden;text-align:left;overflow-wrap:anywhere;word-break:break-word">
  <tr><td class="pad" style="padding:22px 32px">
  <a href="${site}" style="font:600 27px Arial,sans-serif;letter-spacing:-1.45px;text-decoration:none;color:#141f1b">Firma<span style="font-weight:500;color:#073f32">deal</span></a>
  </td></tr>
  <tr><td class="pad" bgcolor="#073f32" style="padding:28px 32px;color:#fff">
  <h1 style="font:normal 35px/40px Georgia,serif;letter-spacing:-1px;margin:0">${escape(heading)}</h1>
  <p style="font:16px/24px Arial,sans-serif;color:#deeee6;margin:10px 0 0">${block(detail)}</p></td></tr>
  <tr><td class="pad" style="padding:28px 32px">
  ${offer ? `<div style="background:#edf5f0;padding:16px 20px;margin-bottom:22px;border-radius:12px;color:#073f32"><span style="font-size:14px">Preisvorschlag</span><br><strong style="font-size:29px;letter-spacing:-1px">${escape(offer)}</strong></div>` : ""}
  ${message ? `<p style="margin:0 0 20px;line-height:1.55">${block(message)}</p>` : ""}
  ${contacts?.length ? `<p style="font-size:15px;line-height:1.6;border-top:1px solid #dae7de;padding-top:16px;margin:0 0 22px">${contacts.map(escape).join("<br>")}</p>` : ""}
  <a href="${escape(href)}" style="display:inline-block;padding:13px 22px;background:#073f32;border-radius:28px;color:white;font:bold 15px/21px Arial,sans-serif;text-decoration:none">${escape(action)} →</a>
  ${note ? `<p style="font-size:14px;color:#466357;margin:14px 0 0">${escape(note)}</p>` : ""}
  ${listingUrl ? `<p style="margin:16px 0 0"><a style="color:#073f32" href="${escape(listingUrl)}">Inserat ansehen</a></p>` : ""}
  </td></tr>
  <tr><td style="padding:18px 22px;text-align:center;border-top:1px solid #dfe9e3;font-size:13px;color:#54685e">
  <a style="color:#365547" href="${site}/impressum">Impressum</a> &nbsp; · &nbsp; <a style="color:#365547" href="${site}/datenschutz">Datenschutz</a>
  </td></tr></table></td></tr></table></body></html>`;
}

export function replyAction(email?: string | null, phone?: string | null) {
  if (email) return {
    action: "Per E-Mail antworten",
    href: "mailto:" + encodeURIComponent(email).replace("%40", "@"),
    note: "Sie können auch direkt auf diese E-Mail antworten.",
  };
  const number = phone?.replace(/[^+0-9]/g, "");
  if (number) return { action: "Anrufen", href: "tel:" + number };
  return { action: "Nachrichten öffnen", href: inboxUrl };
}
