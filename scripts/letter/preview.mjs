import http from "node:http";
import {
  lab,
  names,
  copy,
  terms,
  edition,
  safe,
  sectors,
  regions,
  bands,
  generic,
} from "./model.mjs";
if (process.env.VERCEL || process.argv[2] !== "--review")
  throw Error("Local preview only. Pass --review.");
const host = "127.0.0.1:3492";
const state = lab();
function options(name, label, values, chosen) {
  return (
    "<label>" +
    label +
    '<select name="' +
    name +
    '">' +
    values
      .map(
        (v) =>
          "<option" +
          (v === chosen ? " selected" : "") +
          ">" +
          safe(v) +
          "</option>",
      )
      .join("") +
    "</select></label>"
  );
}
const preferences = (f = {}) =>
  options("sector", "Branche", sectors, f.sector) +
  options("region", "Bundesland", regions, f.region) +
  options("band", "Budget für den Kauf", Object.keys(bands), f.band);
const form = (op, p, token, label, body = "") =>
  '<form method=post action="/' +
  op +
  '"><input type=hidden name=purpose value="' +
  p +
  '"><input type=hidden name=code value="' +
  token +
  '">' +
  body +
  "<button>" +
  label +
  "</button></form>";
function mailbox(p) {
  const box = state.preview(p);
  if (!box || box.state === "revoked") return "";
  return (
    "<article><h2>" +
    names[p] +
    "</h2>" +
    (box.state === "pending"
      ? "<p>" +
        box.body +
        "</p>" +
        form("confirm", p, box.confirm, "Anmeldung bestätigen")
      : "<p>Bestätigt · nur lokal</p>" +
        (p === "buyer"
          ? form(
              "preferences",
              p,
              box.manage,
              "Auswahl speichern",
              preferences(box.filter),
            )
          : "") +
        form("unsubscribe", p, box.unsubscribe, "Abbestellen")) +
    "</article>"
  );
}
function page(path) {
  const topics = ["buyer", "seller"];
  const signup =
    '<h1>Was möchten Sie lesen?</h1><p>Wählen Sie einen oder beide Briefe. Sie brauchen kein Konto.</p><footer><form action="/subscribe" method="post"><strong>Testpostfach · keine Adresse erforderlich</strong>' +
    topics
      .map(
        (p) =>
          '<label class="choice"><input type="checkbox" name="' +
          p +
          '"><span><strong>' +
          names[p] +
          "</strong><br>" +
          copy[p] +
          "</span></label>" +
          (p === "buyer"
            ? "<details><summary>Suchauswahl für Angebote</summary>" +
              preferences() +
              "</details>"
            : ""),
      )
      .join("") +
    "<p>" +
    terms +
    "</p><button>Auswahl bestätigen lassen</button></form></footer>";
  const messages =
    path === "/mailbox"
      ? "<h1>Testpostfach</h1><p>" +
        generic +
        "</p>" +
        topics.map(mailbox).join("")
      : "";
  const metrics = state.metrics();
  const dashboard =
    path === "/internal"
      ? "<h1>Interne Vorschau</h1>" +
        metrics.confirmed
          .map(
            (v) =>
              "<p>" + names[v.purpose] + " · bestätigt " + v.count + "</p>",
          )
          .join("") +
        "<p>Zustellungen, qualifizierte Antworten und Nettoerlös nach Erstattungen und Umsatzsteuer sind nicht gemessen.</p>"
      : "";
  const editions =
    path === "/editions"
      ? "<h1>Redaktionsansicht</h1><p>Keine freigegebenen Angebote. Der Käuferbrief wird übersprungen. Hier sehen Sie die Vorlagen ohne Marktdaten.</p>" +
        topics
          .map((p) => {
            const e = edition(p);
            return (
              e.html +
              "<details><summary>Textfassung</summary><pre>" +
              safe(e.plain) +
              "</pre></details>"
            );
          })
          .join("")
      : "";
  return (
    '<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Firmadeal · Lokale Briefvorschau</title><style>body{margin:0 auto;padding:22px;max-width:680px;background:#f4f6f0;color:#173c31;font:16px/1.55 system-ui;overflow-wrap:anywhere}header{font-weight:bold}nav{display:flex;gap:12px;flex-wrap:wrap;padding:18px 0}a{color:#18543c}h1,h2{font:normal 38px/1.09 Georgia}h2{font-size:28px}article,footer{background:white;border:1px solid #d8e1d8;border-radius:18px;padding:20px;margin:14px 0}summary{cursor:pointer;text-decoration:underline}label{display:block;margin:16px 0}.choice{display:flex;gap:10px}.choice input{flex:none;width:21px;height:21px;accent-color:#163d30}select,button{font:inherit;padding:10px;border-radius:9px;border:1px solid #748c80;display:block;max-width:100%;color:#18392b;background:white}button{color:white;background:#18392b;margin-top:14px;cursor:pointer}pre{white-space:pre-wrap;font:inherit}</style><header>Firmadeal · Lokaler Test ohne Versand</header><nav><a href="/">Anmeldung</a><a href="/mailbox">Testpostfach</a><a href="/editions">Ausgaben</a><a href="/internal">Intern</a></nav>' +
    (messages || dashboard || editions || signup) +
    "</html>"
  );
}
http
  .createServer(async (req, res) => {
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
    );
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("Referrer-Policy", "same-origin");
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    const finish = (n, v = "") => {
      res.writeHead(n);
      res.end(v);
    };
    if (req.headers.host !== host) return finish(403);
    if (req.method === "GET")
      return ["/", "/mailbox", "/internal", "/editions"].includes(req.url)
        ? finish(200, page(req.url))
        : finish(404);
    if (
      req.method !== "POST" ||
      req.headers.origin !== "http://" + host ||
      req.headers["content-type"] !== "application/x-www-form-urlencoded"
    )
      return finish(403);
    try {
      let body = "";
      for await (const part of req) {
        body += part;
        if (body.length > 2048) return finish(413);
      }
      const data = Object.fromEntries(new URLSearchParams(body));
      const op = req.url.slice(1);
      if (op === "subscribe") {
        for (const p of ["buyer", "seller"])
          if (data[p] === "on") state.subscribe(p, data);
      } else if (["preferences", "confirm", "unsubscribe"].includes(op))
        state.action(
          op === "unsubscribe" ? "revoke" : op,
          data.purpose,
          data.code,
          data,
        );
      else return finish(404);
      res.setHeader("Location", "/mailbox");
      finish(303);
    } catch {
      finish(400);
    }
  })
  .listen(3492, "127.0.0.1");
