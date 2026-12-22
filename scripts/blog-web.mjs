import { parse, parseFragment } from "parse5";
import { marked } from "marked";
import { setTimeout as sleep } from "node:timers/promises";
import { SITE, sources } from "./content-config.mjs";

export function slug(value) {
  if (typeof value !== "string" || value.length > 110 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(value))
    throw new Error("invalid_slug");
  return value;
}
const attr = (node, key) => node.attrs?.find((a) => a.name === key)?.value;
function* walk(node) {
  yield node;
  for (const child of node.childNodes || []) yield* walk(child);
}
function visible(node) {
  if (!node || ["style", "script", "nav", "footer", "noscript"].includes(node.tagName)) return "";
  return node.value ?? (node.childNodes || []).map(visible).join(" ");
}
const clean = (str) => str.replace(/\s+/gu, " ").trim();
export const plain = (markdown) => clean(visible(parseFragment(marked.parse(markdown))));

async function page(url) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(18000),
    headers: { "User-Agent": "Firmadeal article link checker" },
  });
  if (response.status !== 200 || new URL(response.url).origin !== new URL(url).origin)
    throw new Error("link_failed");
  return response.text();
}
export async function research() {
  const docs = await Promise.allSettled(
    sources.map(async (url) => {
      const nodes = [...walk(parse(await page(url)))];
      const text = nodes
        .filter(
          (n) =>
            (n.tagName === "p" || attr(n, "class") === "text") &&
            /[Ee]rtrag|[Kk]aufpreis|[Kk]unden|[Gg]ewinn|[Ww]ert|[Bb]etrieb|[Nn]achfolg/.test(visible(n)),
        )
        .map((n) => clean(visible(n)))
        .filter((s) => s.length > 65)
        .join("\n");
      if (text.length < 300) throw new Error("source_missing");
      return { url, text: text.slice(0, 3200) };
    }),
  );
  const evidence = docs.filter((r) => r.status === "fulfilled").map((r) => r.value);
  if (evidence.length < 2) throw new Error("sources_unavailable");
  await Promise.all(["/sell", "/listings", "/unternehmenswert"].map((path) => page(SITE + path)));
  return evidence.slice(0, 3);
}

export async function verify(post, read = page, delays = [0, 5000, 15000, 30000]) {
  const path = "/blog/" + slug(post.slug);
  const url = SITE + path;
  const normalize = (s) => s.toLowerCase().replace(/[^a-z0-9äöüß]/g, "");
  const content = post.content.trimStart();
  const heading = content.match(/^#{1,3}\s+(.+)$/m);
  const expected = plain(
    heading?.index === 0 && normalize(heading[1]) === normalize(post.title)
      ? content.slice(heading[0].length)
      : content,
  );
  for (const ms of delays) {
    if (ms) await sleep(ms);
    try {
      const [html, list, xml] = await Promise.all(
        [url, SITE + "/blog", SITE + "/sitemap.xml"].map((u) => read(u)),
      );
      const nodes = [...walk(parse(html))];
      const body = clean(visible(nodes.find((n) => attr(n, "class")?.split(" ").includes("fd-article"))));
      if (
        nodes.some((n) => n.tagName === "h1" && clean(visible(n)) === clean(post.title)) &&
        nodes.some(
          (n) => n.tagName === "link" && attr(n, "rel") === "canonical" && attr(n, "href") === url,
        ) &&
        expected.length > 0 &&
        body.includes(expected) &&
        [...walk(parse(list))].some((n) => n.tagName === "a" && attr(n, "href") === path) &&
        xml.includes("<loc>" + url + "</loc>")
      )
        return true;
    } catch {
      /* Retry only the same public record. */
    }
  }
  return false;
}
