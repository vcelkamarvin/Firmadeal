import { createHash } from "node:crypto";

// Start with concrete seller problems. Further refills use gaps in the actual archive.
const starters = [
  [
    "Maschinenbau",
    "bewerten",
    "Welche Einmaleffekte muss ich vor dem Firmenverkauf aus dem Gewinn herausrechnen?",
  ],
  ["Gebäudereinigung", "nachfolge", "Wie übergebe ich die Objektbetreuung an den Nachfolger?"],
  ["Großhandel", "verkaufen", "Wie belege ich die Abhängigkeit von meinen größten Kunden?"],
  ["Schreinerei", "bewerten", "Wie zeige ich Käufern den Investitionsbedarf meines Maschinenparks?"],
  ["Werbeagentur", "ablauf", "Wie trenne ich laufende Kundenbudgets von einmaligen Projekten?"],
  ["Bäckerei", "verkaufen", "Welche Filialzahlen gehören ins Verkaufsexposé?"],
  ["IT-Dienstleister", "nachfolge", "Wie übergebe ich Wissen aus dem Support ohne den Inhaber?"],
  ["Autowerkstatt", "bewerten", "Wie beeinflusst die Miete der eigenen Halle den Betriebsgewinn?"],
  ["Druckerei", "ablauf", "Wie prüfe ich die Marge offener Aufträge vor dem Verkauf?"],
  ["Hotel", "verkaufen", "Wie erkläre ich saisonale Schwankungen im Käufergespräch?"],
  ["Elektrobetrieb", "nachfolge", "Wie dokumentiere ich die Aufgaben der Bauleiter für die Übergabe?"],
  ["Fahrradhandel", "bewerten", "Wie bereite ich eine Altersliste für den Warenbestand vor?"],
  ["Logistik", "ablauf", "Wie stelle ich Leasingraten und Ersatzbedarf des Fuhrparks gegenüber?"],
  ["Onlineshop", "verkaufen", "Wie zeige ich den Erlös nach Retouren je Produktgruppe?"],
  ["Catering", "nachfolge", "Wie übergebe ich zugesagte Veranstaltungen und Anzahlungen?"],
  ["Gartenbau", "bewerten", "Wie kalkuliere ich die Kosten einer zweiten Führungsebene?"],
  ["Softwarehaus", "verkaufen", "Wie belege ich wiederkehrenden Umsatz nach Kündigungen?"],
  ["Metallbau", "ablauf", "Wie gleiche ich die BWA mit dem Jahresabschluss ab?"],
  ["Ingenieurbüro", "nachfolge", "Wie plane ich die gemeinsame Einarbeitung beim Schlüsselkunden?"],
  ["Restaurant", "bewerten", "Wie wirkt sich unbezahlte Familienarbeit auf das Ergebnis aus?"],
  ["Medizintechnik", "verkaufen", "Wie stelle ich die Abhängigkeit von einem Lieferanten dar?"],
  ["Möbelhandel", "ablauf", "Wie ordne ich Kundenanzahlungen und offene Lieferungen einander zu?"],
  ["Personalvermittlung", "nachfolge", "Wie teste ich die Vertretung des Inhabers vor dem Verkauf?"],
  [
    "Kunststoffverarbeitung",
    "bewerten",
    "Wie rechne ich Energiepreisschwankungen in eine Ergebnisplanung ein?",
  ],
  ["Sprachschule", "verkaufen", "Welche Angaben zur Kursauslastung überzeugen Interessenten?"],
  ["Dachdeckerbetrieb", "ablauf", "Wie trenne ich verbindliche Aufträge von offenen Angeboten?"],
  ["Getränkehandel", "nachfolge", "Wie dokumentiere ich die Rentabilität einzelner Liefertouren?"],
  ["Textilpflege", "bewerten", "Wie lässt sich die Auslastung einer Anlage im Kaufpreisgespräch erklären?"],
  ["Verpackung", "verkaufen", "Wie zeige ich den Umsatzanteil kundenspezifischer Produkte?"],
  ["Labor", "ablauf", "Wie stelle ich eine Liste offener Forderungen nach Fälligkeit zusammen?"],
  ["Konditorei", "nachfolge", "Wie dokumentiere ich Rezepturen und Materialeinsatz für die Übergabe?"],
  ["Werkzeugbau", "bewerten", "Wie zeige ich den Einfluss von Ausschuss auf die Stückkosten?"],
].map(([branche, intent, title], i) => ({
  branche,
  intent,
  title,
  region: "Deutschland",
  published: false,
  score: 100 - i / 2,
}));

const normalize = (s) =>
  s
    .toLowerCase()
    .replaceAll("ä", "ae")
    .replaceAll("ö", "oe")
    .replaceAll("ü", "ue")
    .replaceAll("ß", "ss")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const tokens = (s) =>
  new Set(
    normalize(s)
      .split(" ")
      .filter(
        (t) =>
          t.length >= 4 &&
          !/^(meine|welche|beim|einer|ueber|ohne|einen|ihre|sich|durch|nach|fuer|einem|oder)$/.test(t),
      ),
  );
const overlap = (a, b) => [...a].filter((t) => b.has(t)).length;
export function identify(t) {
  t.id ||= createHash("sha256")
    .update(normalize(t.branche + " " + t.title))
    .digest("hex")
    .slice(0, 20);
  return t;
}
export function similar(a, b) {
  if (a.id && a.id === b.topic_id) return true;
  const x = tokens(a.title),
    y = tokens(b.title);
  const hits = overlap(x, y);
  if (hits >= 2 && hits >= 0.65 * Math.min(x.size, y.size)) return true;
  // Do not resurrect legacy general sale guides already covered under a different title.
  const title = normalize(b.title + " " + (b.slug || ""));
  return (
    !a.generated &&
    title.includes(normalize(a.branche)) &&
    /verkauf/.test(normalize(a.title)) &&
    /verkauf/.test(title)
  );
}
export function usable(queue, archive, blocked) {
  const pool = [];
  for (const t of queue.map(identify)) {
    if (
      t.published ||
      t.intent === "kaufen" ||
      blocked.has(t.id) ||
      [...archive, ...pool].some((b) => similar(t, b))
    )
      continue;
    pool.push(t);
  }
  return pool;
}
export async function refill(queue, archive, blocked, ask) {
  const pool = usable(queue, archive, blocked);
  if (pool.length >= 10) return pool;
  const add = (item) => {
    if (
      pool.length >= 30 ||
      !item ||
      typeof item.title !== "string" ||
      typeof item.branche !== "string" ||
      !["verkaufen", "nachfolge", "ablauf", "bewerten"].includes(item.intent) ||
      !/^[\p{L}0-9 ,.?-]{20,140}$/u.test(item.title) ||
      !/^[\p{L} -]{2,45}$/u.test(item.branche)
    )
      return;
    const topic = identify({
      title: item.title,
      branche: item.branche,
      intent: item.intent,
      score: item.score || 85,
      region: "Deutschland",
      published: false,
      generated: true,
    });
    if (blocked.has(topic.id) || [...archive, ...queue].some((b) => topic.id === b.id || similar(topic, b)))
      return;
    queue.push(topic);
    pool.push(topic);
  };
  starters.forEach(add);
  for (let i = 0; pool.length < 30 && ask && i < 3; i++) {
    const result = await ask(
      `Finde ${36 - pool.length} noch unbeantwortete, fachlich verschiedene Fragen deutscher KMU-Verkäufer zur Aufbereitung von Zahlen, Kunden, Personal oder Ertragswert für die Übergabe. Branchen abwechseln. Keine Wiederholung einer Suchabsicht, keine Namen, Daten, Steuern, Rechtsfragen oder Sonderzeichen. JSON {"topics":[{"title":"Konkrete Frage?","branche":"Branche","intent":"verkaufen oder nachfolge oder ablauf oder bewerten"}]}. Schon behandelt: ${JSON.stringify([...archive, ...queue].map((t) => t.title))}`,
      5000,
    );
    for (const t of result.topics || []) add({ title: t.title, branche: t.branche, intent: t.intent });
  }
  return pool;
}

export function rank(pool, queries, history) {
  const last = history.at(-1);
  return pool
    .map((t) => {
      const words = tokens(t.branche + " " + t.title);
      const match = queries.find(
        (q) =>
          overlap(words, tokens(q)) >= 2 ||
          (normalize(q).includes(normalize(t.branche)) && /verkauf|bewert|nachfolg/.test(q)),
      );
      const score =
        (t.score || 0) +
        (match ? 30 : 0) -
        (t.branche === last?.branche ? 50 : 0) -
        (t.intent === last?.intent ? 25 : 0);
      return {
        ...t,
        priority: score,
        signal: match ? "gsc_28d" : "editorial_gap",
        keyword_de: t.branche + " " + t.title,
      };
    })
    .sort((a, b) => b.priority - a.priority);
}
