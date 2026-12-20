// No provider, network, storage or environment credentials. One fictional mailbox per lab.
import { randomBytes, createHash } from "node:crypto";
const day = 86400000;
const purposes = ["buyer", "seller"];
export const sectors = [
  "Handwerk",
  "Gastronomie",
  "Produktion",
  "IT & Tech",
  "Dienstleistungen",
  "Gesundheit",
  "E-Commerce",
  "Transport & Logistik",
];
export const regions = [
  "Baden-Württemberg",
  "Bayern",
  "Berlin",
  "Brandenburg",
  "Bremen",
  "Hamburg",
  "Hessen",
  "Mecklenburg-Vorpommern",
  "Niedersachsen",
  "Nordrhein-Westfalen",
  "Rheinland-Pfalz",
  "Saarland",
  "Sachsen",
  "Sachsen-Anhalt",
  "Schleswig-Holstein",
  "Thüringen",
];
export const bands = {
  "Ohne Budgetfilter": null,
  "Bis 250.000 €": [0, 250000],
  "250.000 bis 500.000 €": [250000, 500000],
  "Ab 500.000 €": [500000, Infinity],
};
export const names = {
  buyer: "Neue Angebote zur Unternehmensübernahme",
  seller: "Nachfolge Brief",
};
export const copy = {
  buyer:
    "Ich möchte höchstens einmal wöchentlich neue passende Verkaufsangebote per E-Mail erhalten.",
  seller:
    "Ich möchte höchstens alle zwei Wochen einen Praxistipp zur Übergabe und gegebenenfalls freigegebene Kaufgesuche per E-Mail erhalten.",
};
export const terms =
  "Freiwillig und kostenlos. Jederzeit getrennt abbestellbar. Wir verwenden die Adresse und Auswahl nur für den gewählten Versand und den Nachweis Ihrer Einwilligung.";
export const generic =
  "Wenn die Auswahl gültig ist, finden Sie die nächsten Schritte im lokalen Testpostfach.";
export const safe = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (k) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        k
      ],
  );
export const version = "preview-1";
const hash = (t) => createHash("sha256").update(t).digest("hex");
const random = () => randomBytes(32).toString("base64url");
function prefs(input) {
  const { sector, region, band } = input;
  return sectors.includes(sector) &&
    regions.includes(region) &&
    Object.hasOwn(bands, band)
    ? { sector, region, band }
    : null;
}
export function edition(p, items = []) {
  if (!purposes.includes(p)) throw Error("purpose");
  const buyer = p === "buyer";
  const subject = buyer
    ? "Unternehmen zur Übernahme: neue Angebote in Ihrer Region"
    : "Nachfolge vorbereiten: Was soll Ihr Inserat öffentlich zeigen?";
  const content = buyer
    ? [
        "Guten Tag,",
        "Ihre Suchauswahl bestimmt, welche Angebote Sie erhalten.",
        ...items,
        "Prüfen Sie vor dem ersten Gespräch, welche Aufgaben heute bei der Geschäftsführung liegen. Fragen Sie, wer nach der Übergabe Personal, Einkauf und Kundenkontakte betreut.",
        "Alle Angebote ansehen · /listings",
      ]
    : [
        "Guten Tag,",
        "Lesen Sie Ihren Entwurf einmal mit den Augen eines Kunden aus Ihrer Region. Wäre Ihr Betrieb schon an einem einzelnen Produkt oder einer seltenen Maschine zu erkennen?",
        "Ersetzen Sie den Ortsnamen durch das Bundesland. Beschreiben Sie die Aufgabe des Teams statt einzelner Personen. Lassen Sie Kundennamen, Straßenschilder und Dokumente weg.",
        "Prüfen Sie vor der Freigabe die Käuferansicht. Geben Sie vertrauliche Details erst in einem geeigneten geschützten Rahmen weiter.",
        ...items,
        "Inserat vorbereiten · /sell",
      ];
  const lines = [
    ...content,
    "Ihr Firmadeal-Team",
    names[p] +
      " · Einstellungen ändern oder abmelden im lokalen Testpostfach · /datenschutz · /impressum",
  ];
  return {
    subject,
    plain: [subject, ...lines].join("\n\n"),
    html:
      "<article lang=de><h2>" +
      safe(subject) +
      "</h2>" +
      lines.map((line) => "<p>" + safe(line) + "</p>").join("") +
      "</article>",
  };
}
export function eligible(p, r, filter, now, last = 0) {
  const buyer = p === "buyer";
  if (
    !purposes.includes(p) ||
    r.kind !== (buyer ? "listing" : "request") ||
    r.country !== "DE" ||
    r.state !== "published" ||
    r.publicVisible !== true ||
    r.approved !== true ||
    r.newsletterConsent !== true ||
    r.withdrawn !== false ||
    r.test !== false ||
    !Number.isFinite(r.until) ||
    r.until <= now ||
    !(r.at > last && r.at <= now) ||
    !Number.isFinite(r.at) ||
    !sectors.includes(r.sector) ||
    !regions.includes(r.region)
  )
    return false;
  if (!buyer) return true;
  if (
    !prefs(filter) ||
    r.paid !== true ||
    filter.sector !== r.sector ||
    filter.region !== r.region
  )
    return false;
  const b = bands[filter.band];
  return (
    !b ||
    (Number.isSafeInteger(r.lo) &&
      Number.isSafeInteger(r.hi) &&
      0 <= r.lo &&
      r.lo <= r.hi &&
      r.lo <= b[1] &&
      r.hi >= b[0])
  );
}
export function lab(clock = Date.now) {
  const records = new Map(),
    mailbox = new Map(),
    sent = new Map(),
    last = new Map(),
    receipts = new Set();
  let blocked = false,
    attempts = [];
  function subscribe(p, input = {}) {
    const now = clock();
    attempts = attempts.filter((t) => now - t < 60000);
    if (attempts.length >= 6) return generic;
    attempts.push(now);
    const f = p === "buyer" ? prefs(input) : {};
    const old = records.get(p);
    if (
      !purposes.includes(p) ||
      !f ||
      blocked ||
      old?.state === "confirmed" ||
      (old?.state === "pending" && old.expires > now)
    )
      return generic;
    const token = random();
    records.set(p, {
      state: "pending",
      requested: now,
      version,
      text: copy[p] + " " + terms,
      filter: f,
      expires: now + day,
      proof: hash(token),
    });
    mailbox.set(p, {
      confirm: token,
      body:
        "Bitte bestätigen Sie Ihre Anmeldung für „" +
        names[p] +
        "“. Die Bestätigung gilt 24 Stunden. Falls Sie diese nicht angefordert haben, ignorieren Sie diese Nachricht.",
    });
    return generic;
  }
  function action(op, p, t, input = {}) {
    const r = records.get(p);
    if (!r || blocked || typeof t !== "string" || t.length !== 43) return false;
    if (op === "confirm") {
      if (
        r.state !== "pending" ||
        r.expires <= clock() ||
        r.proof !== hash(t) ||
        r.version !== version
      )
        return false;
      const manage = random(),
        unsubscribe = random();
      delete r.proof;
      Object.assign(r, {
        state: "confirmed",
        confirmed: clock(),
        manage: hash(manage),
        unsubscribe: hash(unsubscribe),
      });
      mailbox.set(p, { manage, unsubscribe });
      return true;
    }
    if (r.state !== "confirmed") return false;
    if (op === "revoke" && hash(t) === r.unsubscribe) {
      records.set(p, {
        state: "revoked",
        requested: r.requested,
        confirmed: r.confirmed,
        version: r.version,
        text: r.text,
        revoked: clock(),
      });
      mailbox.delete(p);
      return true;
    }
    if (
      op === "preferences" &&
      p === "buyer" &&
      hash(t) === r.manage &&
      prefs(input)
    ) {
      r.filter = prefs(input);
      r.changed = clock();
      return true;
    }
    return false;
  }
  function queue(p, id) {
    const r = records.get(p);
    if (blocked || !id || r?.state !== "confirmed") return null;
    return { p, id, generation: r.confirmed, permission: r.manage };
  }
  function dispatch(job, source, editorApproved = false) {
    if (!job) return false;
    const { p, id, permission } = job,
      r = records.get(p),
      key = p + "/" + id;
    const now = clock(),
      prev = last.get(p);
    if (
      blocked ||
      r?.state !== "confirmed" ||
      permission !== r.manage ||
      r.version !== version ||
      receipts.has(key) ||
      (prev !== undefined && now - prev < (p === "buyer" ? 7 : 14) * day)
    )
      return false;
    const list = source().filter((x) =>
      eligible(
        p,
        x,
        r.filter,
        now,
        Math.max(prev ?? 0, r.confirmed, now - (p === "buyer" ? 7 : 14) * day),
      ),
    );
    const summaries = [
      ...new Set(
        list.map(
          (x) =>
            (p === "buyer" ? "Angebot" : "Kaufgesuch") +
            " · " +
            x.sector +
            " · " +
            x.region,
        ),
      ),
    ];
    if (
      (p === "buyer" && !summaries.length) ||
      (p === "seller" && editorApproved !== true) ||
      blocked ||
      records.get(p) !== r ||
      r.state !== "confirmed" ||
      receipts.has(key)
    )
      return false;
    const result = edition(p, summaries);
    sent.set(key, result);
    receipts.add(key);
    last.set(p, now);
    return result;
  }
  return {
    subscribe,
    action,
    queue,
    dispatch,
    // Local mailbox simulator only. No HTTP provider webhook is trusted.
    suppress(reason) {
      if (["bounce", "complaint"].includes(reason)) {
        blocked = true;
        mailbox.clear();
      }
    },
    preview(p) {
      const r = records.get(p);
      if (blocked || !r || (r.state === "pending" && clock() >= r.expires))
        return null;
      return { ...mailbox.get(p), state: r.state, filter: r.filter };
    },
    metrics() {
      return {
        confirmed: purposes.map((p) => ({
          purpose: p,
          count: Number(!blocked && records.get(p)?.state === "confirmed"),
        })),
        delivered: null,
        qualified: null,
        paidNet: null,
      };
    },
    outbound: false,
  };
}
