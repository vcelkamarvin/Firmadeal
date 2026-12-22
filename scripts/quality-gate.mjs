import { marked } from "marked";
import { plain, slug } from "./blog-web.mjs";
import { BANNED_PHRASES } from "./content-config.mjs";

const dims = [
  "intent_match",
  "information_gain",
  "uniqueness",
  "eeat_accuracy",
  "factual_safety",
  "german_quality",
  "structure",
];
const critical = ["information_gain", "eeat_accuracy", "german_quality", "factual_safety"];
const fail = (reason) => ({ pass: false, reason, min: 0 });

export function checkMarkdown(article, evidence) {
  try {
    slug(article.slug);
  } catch {
    return fail("invalid_slug");
  }
  const { content, title, excerpt } = article;
  if (
    ![title, excerpt, content].every((x) => typeof x === "string" && x.trim()) ||
    /[<>\n]/.test(title + excerpt)
  )
    return fail("invalid_fields");
  if (title.length > 75 || excerpt.length > 160)
    return fail("Titel maximal 75 Zeichen und Vorspann maximal 160 Zeichen");
  if (marked.lexer(content).find((t) => t.type !== "space")?.type !== "paragraph")
    return fail("Direkte Antwort als Absatz vor der ersten Überschrift");
  const text = plain(content);
  if (text.split(/\s+/).length < 800) return fail("mindestens 800 Wörter im Artikeltext");
  const body = [title, excerpt, text].join(" ").toLowerCase();
  const banned = BANNED_PHRASES.find((s) => body.includes(s.toLowerCase()));
  if (banned) return fail("verbotene Phrase " + banned);
  if (!body.includes("deutschland") || !/rechenbeispiel/i.test(text) || !/\d/.test(text))
    return fail("Deutschland und Rechenbeispiel fehlen");
  const links = new Set();
  const tokens = marked.lexer(content);
  let unsafe = false;
  marked.walkTokens(tokens, (t) => {
    if (["html", "image", "code", "codespan"].includes(t.type)) unsafe = true;
    if (t.type === "link") {
      if (!t.text.trim()) unsafe = true;
      links.add(t.href);
    }
  });
  const external = evidence.map((s) => s.url);
  const allowed = ["/sell", "/listings", "/unternehmenswert", ...external];
  if (unsafe || [...links].some((h) => !allowed.includes(h)))
    return fail("Nur erlaubte Markdown-Links, kein HTML oder Code");
  if (!links.has("/sell") || !links.has("/listings"))
    return fail("Pflichtlinks /sell und /listings einfügen");
  if (external.filter((h) => links.has(h)).length < 2)
    return fail("Zwei verschiedene IHK-Belege direkt im Text einbauen");
  const faq = tokens.findIndex((t) => t.depth === 2 && /häufige fragen|faq/i.test(t.text));
  let answers = 0;
  if (faq >= 0) {
    const rest = tokens.slice(faq + 1).filter((t) => t.type !== "space");
    for (const [i, t] of rest.entries()) {
      if (t.depth === 2) break;
      if (t.depth === 3 && t.text.includes("?") && rest[i + 1]?.type === "paragraph") answers++;
    }
  }
  if (answers < 4) return fail("Vier ### Fragen? mit Antwortabsätzen unter ## Häufige Fragen erforderlich");
  return { pass: true };
}

export async function runQualityGate({ article, topic, evidence, ask, existing = [] }) {
  const check = checkMarkdown(article, evidence);
  if (!check.pass) return check;
  const scores =
    await ask(`Prüfe als strenger unabhängiger Redakteur den vollständigen Artikel samt Titel und Vorspann.
Je 0 bis 10 Punkte für ${dims.join(", ")}. 7 ist veröffentlichungsreif. Prüfe natürliche deutsche Sprache, sofortige Antwort, praktischen Nutzen, Branchenbezug, FAQ, alle Rechenschritte und alle Quellenzuordnungen anhand der Auszüge.
Gib für fehlerhafte Grammatik oder unidiomatische deutsche Sätze höchstens 5 Punkte in german_quality. Prüfe, dass die Handlungsempfehlungen zum gezeigten Beispiel passen. Setze supported=false bei unbelegten Verallgemeinerungen über Betriebe oder Käufer, bei unbelegten Tatsachen, ungestützten rechtlichen oder steuerlichen Aussagen, falschen Rechnungen, erfundenen Versprechen oder fehlendem praktischen Vorgehen. Empfehlungen und ausdrücklich fiktive Annahmen sind erlaubt, keine erfundenen Marktzahlen. Prüfe die Suchabsicht gegen bestehende Beiträge, auch bei anderer Wortwahl. Andere Frage im selben Gewerbe nur bei eigenständigem Nutzen.
JSON mit allen sieben Punktwerten als Zahlen, supported (boolean), duplicate (boolean), invented_numbers (boolean), notes (konkrete Korrekturen).
Thema: ${topic.title}
Bestehende Titel: ${JSON.stringify(existing)}
Quellenauszüge: ${JSON.stringify(evidence)}
Artikel: ${JSON.stringify([article.title, article.excerpt, article.content])}`);
  if (!dims.every((k) => Number.isFinite(scores?.[k]) && scores[k] >= 0 && scores[k] <= 10))
    return fail("invalid_critic");
  const min = Math.min(...dims.map((k) => scores[k]));
  const pass =
    scores.supported === true &&
    scores.duplicate === false &&
    scores.invented_numbers === false &&
    min >= 6 &&
    critical.every((k) => scores[k] >= 7);
  return { pass, min, reason: pass ? null : JSON.stringify(scores) };
}
