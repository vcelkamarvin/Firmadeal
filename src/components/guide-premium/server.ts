// Server-only implementation. Never import runtime values from this module into a client component.
import { Buffer } from "node:buffer";

export type Market = "de" | "us" | "buyer-de" | "buyer-us";
export type Values = Record<string, number>;
export type Field = {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: "money" | "percent" | "months";
};
export type Output = { id: string; label: string; value: number };
export type Tool = {
  title: string;
  explanation: string;
  disclaimer: string;
  currency: "EUR" | "USD";
  fields: Field[];
  outputs: Output[];
  checklist: string[];
};
const MAX_MONEY = 1_000_000_000;
const markets = new Set<string>(["de", "us", "buyer-de", "buyer-us"]);
export function isMarket(value: unknown): value is Market {
  return typeof value === "string" && markets.has(value);
}
const isUS = (market: Market) => market === "us" || market === "buyer-us";
const isBuyer = (market: Market) => market.startsWith("buyer-");

function field(
  id: string, label: string, value: number, unit: Field["unit"] = "money",
  min = 0, max = MAX_MONEY, step = 0.01,
): Field {
  return { id, label, value, min, max, step, unit };
}

function specification(market: Market): Omit<Tool, "outputs"> & {
  outputLabels: Record<string, string>;
} {
  const us = isUS(market), buyer = isBuyer(market);
  const t = (en: string, de: string) => us ? en : de;
  const currency = us ? "USD" : "EUR";
  const common = {
    currency,
    disclaimer: t(
      "Fictional practice scenarios, not a valuation, forecast, financing offer, or individual advice. Taxes and transaction costs are excluded unless entered in available cash. Verify assumptions independently.",
      "Fiktive Übungsrechnungen, keine Bewertung, Prognose, Finanzierungszusage oder individuelle Beratung. Steuern und Transaktionskosten bleiben unberücksichtigt, sofern sie nicht im verfügbaren Betrag erfasst sind. Annahmen unabhängig prüfen.",
    ),
  } as const;
  if (!buyer) {
    return {
      ...common,
      title: t("Compare two purchase offers", "Zwei Kaufangebote vergleichen"),
      explanation: t(
        "Enter the total price and deferred amount for each offer. Cash at signing assumes the rest is paid when the deal closes; it is gross, not net proceeds. Deferred amounts are nominal and not guaranteed.",
        "Gesamtpreis und spätere Zahlung je Angebot eingeben. Die Bruttozahlung bei Unterzeichnung setzt voraus, dass der Rest beim Vollzug fließt; sie ist kein Nettoerlös. Spätere Beträge sind nominal und nicht garantiert.",
      ),
      fields: [
        field("priceA", t("Offer A · total price", "Angebot A · Gesamtkaufpreis"), us ? 480_000 : 500_000),
        field("deferredA", t("Offer A · deferred payment", "Angebot A · spätere Zahlung"), us ? 60_000 : 150_000),
        field("priceB", t("Offer B · total price", "Angebot B · Gesamtkaufpreis"), us ? 510_000 : 460_000),
        field("deferredB", t("Offer B · deferred payment", "Angebot B · spätere Zahlung"), us ? 160_000 : 60_000),
      ],
      outputLabels: {
        cashA: t("A · gross cash at signing/closing", "A · Bruttozahlung bei Unterzeichnung/Vollzug"),
        deferredA: t("A · deferred amount", "A · späterer Betrag"),
        cashB: t("B · gross cash at signing/closing", "B · Bruttozahlung bei Unterzeichnung/Vollzug"),
        deferredB: t("B · deferred amount", "B · späterer Betrag"),
        difference: t("Difference in cash at closing (A minus B)", "Differenz der Sofortzahlung (A minus B)"),
      },
      checklist: [
        t("Agree what is included in the purchase price (assets, stock, debt and working capital).", "Festlegen, was im Kaufpreis enthalten ist (Vermögenswerte, Vorräte, Schulden, Working Capital)."),
        t("Obtain independent proof of buyer funding and the source of cash at closing.", "Finanzierungsnachweis und Herkunft der Sofortzahlung unabhängig prüfen."),
        t("Agree signing, closing, conditions and the actual payment date.", "Unterzeichnung, Vollzug, Bedingungen und tatsächlichen Zahlungstermin festlegen."),
        t("Write down seller-note principal, interest, schedule, collateral and default terms.", "Verkäuferdarlehen: Betrag, Zins, Tilgung, Sicherheiten und Verzugsregeln festhalten."),
        t("Specify any earn-out metric, measurement period, reporting and dispute mechanism.", "Earn-out: Kennzahl, Messzeitraum, Berichterstattung und Streitbeilegung definieren."),
        t("Review tax, transaction costs and debt repayment with qualified advisers.", "Steuern, Transaktionskosten und Schuldentilgung fachlich prüfen lassen."),
        t("Agree due diligence, confidentiality, transition and responsibility for employees.", "Due Diligence, Vertraulichkeit, Übergabe und Verantwortung für Mitarbeitende klären."),
        us
          ? "Have a qualified professional review the LOI, purchase agreement and guarantees."
          : "Absichtserklärung, Kaufvertrag, Garantien und ggf. notarielle Form fachlich prüfen lassen.",
      ],
    };
  }
  return {
    ...common,
    title: t("Purchase price and loan calculator", "Kaufpreis- und Ratenrechner"),
    explanation: t(
      "Illustrative fixed-rate loan, equal monthly payments, no fees or balloon payment. Available monthly cash is after operating costs and owner pay, before loan payments and taxes.",
      "Modell eines Festzinsdarlehens mit gleichbleibenden Monatsraten, ohne Gebühren oder Schlussrate. Verfügbarer Monatsbetrag nach Betriebskosten und Unternehmerlohn, vor Schuldendienst und Steuern.",
    ),
    fields: [
      field("price", t("Purchase price", "Kaufpreis"), us ? 660_000 : 400_000),
      field("equity", t("Cash contribution", "Eigenkapital für den Kauf"), us ? 132_000 : 100_000),
      field("annualRate", t("Nominal annual interest rate", "Nominaler Jahreszins"), us ? 10 : 6.5, "percent", 0, 100, 0.001),
      field("term", t("Loan term in months", "Laufzeit in Monaten"), 120, "months", 1, 360, 1),
      field("elapsed", t("Balance after this many payments", "Restschuld nach dieser Anzahl Raten"), 12, "months", 0, 360, 1),
      field("available", t("Monthly cash available before debt payments", "Verfügbarer Monatsbetrag vor Kreditrate"), us ? 9583.33 : 6500, "money", -MAX_MONEY),
    ],
    outputLabels: {
      financed: t("Financed purchase price", "Finanzierter Kaufpreis"),
      payment: t("Monthly installment", "Monatsrate"),
      balance: t("Loan balance after selected payments", "Restschuld nach den gewählten Raten"),
      remaining: t("Monthly cash remaining after installment", "Verfügbarer Monatsbetrag nach Rate"),
      interest: t("Total interest over the full term", "Gesamtzinsen über die Laufzeit"),
    },
    checklist: [
      t("Reconcile seller-reported earnings to accounts, bank deposits and tax returns.", "Ertragsangaben mit Buchhaltung, Bankeingängen und Steuerunterlagen abgleichen."),
      t("Check recurring revenue, customer concentration, contracts and staff dependencies.", "Wiederkehrende Umsätze, Kundenkonzentration, Verträge und Personalabhängigkeiten prüfen."),
      t("Clarify inventory, debt, working capital and the assets included in the price.", "Vorräte, Schulden, Working Capital und enthaltene Vermögenswerte klären."),
      t("Include closing costs, repairs, cash reserve and owner pay in your own scenario.", "Nebenkosten, Reparaturen, Liquiditätsreserve und Unternehmerlohn separat einplanen."),
      t("Stress-test lower available cash and higher interest before committing.", "Weniger verfügbare Liquidität und höhere Zinsen als Stressszenario rechnen."),
      t("Obtain written lender terms; compare collateral, covenants and seller financing.", "Schriftliche Kreditkonditionen, Sicherheiten, Auflagen und Verkäuferdarlehen vergleichen."),
      t("Agree a due-diligence period, exit conditions and transfer plan.", "Due-Diligence-Frist, Rücktrittsbedingungen und Übergabeplan vereinbaren."),
      us
        ? "Review the LOI, purchase agreement, guarantees and tax structure with qualified advisers."
        : "Absichtserklärung, Kaufvertrag, Garantien und steuerliche Struktur fachlich prüfen lassen.",
    ],
  };
}

export function validateValues(market: Market, input: unknown): Values {
  const fields = specification(market).fields;
  if (!input || typeof input !== "object" || Array.isArray(input)) throw Error("Invalid values");
  const raw = input as Record<string, unknown>, v: Values = {};
  if (Object.keys(raw).length !== fields.length) throw Error("Invalid values");
  for (const f of fields) {
    const n = raw[f.id];
    if (typeof n !== "number" || !Number.isFinite(n) || n < f.min || n > f.max) throw Error("Invalid values");
    if (f.unit === "months" && !Number.isInteger(n)) throw Error("Invalid months");
    v[f.id] = n;
  }
  if (isBuyer(market)) {
    if (v.equity > v.price || v.elapsed > v.term) throw Error("Invalid contribution or elapsed");
  } else if (v.deferredA > v.priceA || v.deferredB > v.priceB) {
    throw Error("Deferred exceeds price");
  }
  return v;
}

export function calculate(market: Market, input: unknown): Values {
  const v = validateValues(market, input);
  if (!isBuyer(market)) {
    const cashA = v.priceA - v.deferredA, cashB = v.priceB - v.deferredB;
    return { cashA, deferredA: v.deferredA, cashB, deferredB: v.deferredB, difference: cashA - cashB };
  }
  const financed = v.price - v.equity;
  const r = v.annualRate / 1200;
  // Stable even at near-zero rates; no rounding until presentation.
  const zeroRate = r < 1e-12; // Match the workbook convention for negligible rates.
  const denominator = zeroRate ? 0 : -Math.expm1(-v.term * Math.log1p(r));
  const payment = zeroRate ? financed / v.term : financed * (r / denominator);
  const remainingMonths = v.term - v.elapsed;
  const balance = remainingMonths === 0 ? 0
    : v.elapsed === 0 ? financed
    : zeroRate ? financed * remainingMonths / v.term
    : financed * (-Math.expm1(-remainingMonths * Math.log1p(r)) / denominator);
  return {
    financed, payment, balance,
    remaining: v.available - payment,
    interest: Math.max(0, payment * v.term - financed),
  };
}
export function getTool(market: Market, input?: unknown): Tool {
  const { outputLabels, ...spec } = specification(market);
  const v = input === undefined
    ? Object.fromEntries(spec.fields.map(f => [f.id, f.value]))
    : validateValues(market, input);
  const results = calculate(market, v);
  return {
    ...spec,
    fields: spec.fields.map(f => ({ ...f, value: v[f.id] })),
    outputs: Object.entries(outputLabels).map(([id, label]) => ({ id, label, value: results[id] })),
  };
}

// Minimal OOXML workbook: numerical inputs remain editable, outputs retain real Excel formulas.
// No public asset and no dependency on a spreadsheet service or extra package.
const xml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PKG = "http://schemas.openxmlformats.org/package/2006/relationships";

function crc32(data: Buffer) {
  let crc = 0xffffffff;
  for (const b of data) {
    crc ^= b;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function zip(parts: Record<string, string>): Buffer {
  const local: Buffer[] = [], central: Buffer[] = [];
  let offset = 0, directorySize = 0;
  for (const [path, content] of Object.entries(parts)) {
    const name = Buffer.from(path), data = Buffer.from(content), crc = crc32(data);
    const h = Buffer.alloc(30), c = Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(33, 12);
    h.writeUInt32LE(crc, 14); h.writeUInt32LE(data.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(name.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(33, 14);
    c.writeUInt32LE(crc, 16); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(data.length, 24);
    c.writeUInt16LE(name.length, 28); c.writeUInt32LE(offset, 42);
    local.push(h, name, data); central.push(c, name);
    offset += h.length + name.length + data.length; directorySize += c.length + name.length;
  }
  const end = Buffer.alloc(22), count = Object.keys(parts).length;
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(count, 8); end.writeUInt16LE(count, 10);
  end.writeUInt32LE(directorySize, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, ...central, end]);
}

export function workbook(market: Market, input: unknown): Buffer {
  const tool = getTool(market, validateValues(market, input));
  const us = isUS(market), buyer = isBuyer(market);
  const t = (en: string, de: string) => us ? en : de;
  const rows: string[] = [];
  const str = (ref: string, v: string, style = 0) => '<c r="' + ref + '" s="' + style + '" t="inlineStr"><is><t xml:space="preserve">' + xml(v) + '</t></is></c>';
  const num = (ref: string, v: number, style = 0) => '<c r="' + ref + '" s="' + style + '"><v>' + v + '</v></c>';
  const formula = (ref: string, f: string, result: number, style = 2) => '<c r="' + ref + '" s="' + style + '"><f>' + xml(f) + '</f><v>' + result + '</v></c>';
  const row = (n: number, cells: string[], height?: number) => rows.push('<row r="' + n + '"' + (height ? ' ht="' + height + '" customHeight="1"' : '') + '>' + cells.join("") + '</row>');
  row(1, [str("A1", tool.title, 3)]);
  row(2, [str("A2", tool.explanation + " " + tool.disclaimer, 4)], 90);
  row(3, [str("A3", t("Edit the blue input cells; outputs recalculate.", "Blaue Eingabezellen bearbeiten; Ergebnisse werden neu berechnet."), 4)], 32);
  tool.fields.forEach((f, i) => {
    const n = i + 4, suffix = f.unit === "money" ? tool.currency : f.unit === "percent" ? "%" : t("months", "Monate");
    row(n, [str("A" + n, f.label + " (" + suffix + ")"), num("B" + n, f.value, f.unit === "percent" ? 5 : f.unit === "months" ? 6 : 1)]);
  });
  const a = buyer
    ? "AND(COUNT(B4:B9)=6,B4>=0,B4<=1000000000,B5>=0,B5<=B4,B6>=0,B6<=100,B7>=1,B7<=360,MOD(B7,1)=0,B8>=0,B8<=B7,MOD(B8,1)=0,ABS(B9)<=1000000000)"
    : "AND(COUNT(B4:B7)=4,MIN(B4:B7)>=0,MAX(B4:B7)<=1000000000,B5<=B4,B7<=B6)";
  row(11, [str("A11", t("Input check (1 = valid, 0 = invalid)", "Eingabeprüfung (1 = gültig, 0 = ungültig)"), 3), formula("B11", "IFERROR(IF(" + a + ",1,0),0)", 1, 0)]);
  row(12, [str("A12", t("Calculated results", "Berechnete Ergebnisse"), 3), str("B12", tool.currency, 3)]);
  // Output rows match tool.outputs. Invalid spreadsheet inputs show blank result cells.
  const formulas = buyer ? [
    "B4-B5",
    "IF(OR(B6=0,B6/1200<1E-12),B13/B7,-PMT(B6/1200,B7,B13))",
    "IF(B8=B7,0,IF(B8=0,B13,IF(OR(B6=0,B6/1200<1E-12),B13*(B7-B8)/B7,MAX(0,-PV(B6/1200,B7-B8,B14)))))",
    "B9-B14",
    "MAX(0,B14*B7-B13)",
  ] : ["B4-B5", "B5", "B6-B7", "B7", "B13-B15"];
  tool.outputs.forEach((out, i) => {
    const n = i + 13;
    row(n, [str("A" + n, out.label), formula("B" + n, 'IF(B11=1,' + formulas[i] + ',"")', out.value)]);
  });
  row(19, [str("A19", t("Negotiation checklist", "Verhandlungscheckliste"), 3), str("B19", t("Done?", "Erledigt?"), 3)]);
  tool.checklist.forEach((item, i) => {
    const n = i + 20;
    row(n, [str("A" + n, item, 4), str("B" + n, t("No", "Nein"), 4)], 44);
  });
  const sheet = XML + '<worksheet xmlns="' + NS + '"><cols><col min="1" max="1" width="82" customWidth="1"/><col min="2" max="2" width="25" customWidth="1"/></cols><sheetData>' + rows.join("") + '</sheetData><mergeCells count="2"><mergeCell ref="A2:B2"/><mergeCell ref="A3:B3"/></mergeCells></worksheet>';
  const types = XML + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>';
  const rels = (entries: [string, string, string][]) => XML + '<Relationships xmlns="' + PKG + '">' + entries.map(([id, type, target]) => '<Relationship Id="' + id + '" Type="' + REL + '/' + type + '" Target="' + target + '"/>').join("") + '</Relationships>';
  // Blue fill = editable inputs, gray fill = calculated output; money uses two decimal places.
  const styles = XML + '<styleSheet xmlns="' + NS + '"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDDEEFF"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF0F0F0"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="7"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="4" fontId="0" fillId="2" borderId="0" xfId="0" applyNumberFormat="1" applyFill="1"/><xf numFmtId="4" fontId="0" fillId="3" borderId="0" xfId="0" applyNumberFormat="1" applyFill="1"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment wrapText="1" vertical="center"/></xf><xf numFmtId="0" fontId="0" fillId="2" borderId="0" xfId="0" applyFill="1"/><xf numFmtId="1" fontId="0" fillId="2" borderId="0" xfId="0" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  return zip({
    "[Content_Types].xml": types,
    "_rels/.rels": rels([["rId1", "officeDocument", "xl/workbook.xml"]]),
    "xl/workbook.xml": XML + '<workbook xmlns="' + NS + '" xmlns:r="' + REL + '"><sheets><sheet name="' + (us ? "Deal model" : "Kaufmodell") + '" sheetId="1" r:id="rId1"/></sheets><calcPr calcMode="auto" fullCalcOnLoad="1"/></workbook>',
    "xl/_rels/workbook.xml.rels": rels([["rId1", "worksheet", "worksheets/sheet1.xml"], ["rId2", "styles", "styles.xml"]]),
    "xl/worksheets/sheet1.xml": sheet,
    "xl/styles.xml": styles,
  });
}

type Verify = (market: Market, nonce: string, receipt: string) => Promise<{ paid?: boolean } | { pk: string }>;
const HEADERS = {
  "Cache-Control": "private, no-store, max-age=0",
  "X-Robots-Tag": "noindex, noarchive",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
};
function json(value: object, status = 200) {
  return Response.json(value, { status, headers: HEADERS });
}
const LIMIT = 4096;
async function body(req: Request): Promise<unknown> {
  const reader = req.body?.getReader();
  if (!reader) throw Error("Missing body");
  try {
    let count = 0;
    const chunks: Uint8Array[] = [];
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      count += value.byteLength;
      if (count > LIMIT) { await reader.cancel(); throw Error("Too large"); }
      chunks.push(value);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } finally { reader.releaseLock(); }
}

// The injected verifier is the existing signed receipt + live sandbox session/charge check.
// Every access (including model download, recalculation and heartbeat) rechecks Stripe.
export async function handlePremium(req: Request, verify: Verify): Promise<Response> {
  if (
    req.method !== "POST" ||
    req.headers.get("origin") !== "https://www.firmadeal.de" ||
    req.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json" ||
    Number(req.headers.get("content-length")) > LIMIT
  ) return json({}, 403);
  let payload: Record<string, unknown>;
  try {
    const raw = await body(req);
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw Error("Bad body");
    payload = raw as Record<string, unknown>;
  } catch { return json({}, 400); }
  const { market, nonce, receipt, action, values } = payload;
  if (!isMarket(market) || typeof action !== "string" || !["open", "check", "calculate", "model"].includes(action)) return json({}, 400);
  if (typeof nonce !== "string" || !/^[a-f0-9]{64}$/.test(nonce) ||
    typeof receipt !== "string" || !/^cs_test_[a-zA-Z0-9]{10,150}\.[a-f0-9]{64}$/.test(receipt)) return json({}, 403);
  try {
    const status = await verify(market, nonce, receipt);
    if (!("paid" in status) || status.paid !== true) return json({}, 403);
  } catch {
    // Invalid receipts, unavailable sandbox, and verification failures all deny access.
    return json({}, 403);
  }
  if (action === "check") return json({ paid: true });
  if (action === "open") return json(getTool(market));
  let valid: Values;
  try { valid = validateValues(market, values); }
  catch { return json({ error: "invalid_values" }, 422); }
  if (action === "calculate") return json(getTool(market, valid));
  return new Response(new Uint8Array(workbook(market, valid)), {
    headers: {
      ...HEADERS,
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="guide-model-' + market + '.xlsx"',
    },
  });
}
