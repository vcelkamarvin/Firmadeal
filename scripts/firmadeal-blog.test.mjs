import test from "node:test";
import assert from "node:assert/strict";
import { berlinDay, date, report, metrics } from "./blog-report.mjs";
import { draft, execute, today } from "./blog-run.mjs";
import { identify, refill, rank } from "./blog-topics.mjs";
import { range, submit } from "./gsc-submit.mjs";
import { slug, verify } from "./blog-web.mjs";
import { SITE, sources } from "./content-config.mjs";
import { checkMarkdown } from "./quality-gate.mjs";

const topic = identify({
  title: "Wie stelle ich die Kundenbindung für einen Käufer dar?",
  branche: "Handel",
  intent: "verkaufen",
  score: 95,
});
const evidence = sources.slice(0, 2).map((url) => ({ url, text: "Test" }));
const article = {
  reason_cs: "Důvod výběru.",
  summary_cs: "Obsah článku.",
  seller_takeaway_cs: "Doporučení.",
  title: "Kundenbindung im Handel",
  slug: "kundenbindung",
  excerpt: "Test",
  content:
    "Deutschland. " +
    "Eine praktische Anleitung. ".repeat(270) +
    "\n\n## Rechenbeispiel\n\n3 + 4 = 7. " +
    ["/sell", "/listings", ...sources.slice(0, 2)].map((h) => "[Link](" + h + ")").join(" ") +
    "\n\n## Häufige Fragen\n\n" +
    [1, 2, 3, 4].map((i) => "### Frage " + i + "?\n\nAntwort.\n\n").join(""),
};
const scores = {
  intent_match: 8,
  information_gain: 8,
  uniqueness: 8,
  eeat_accuracy: 8,
  factual_safety: 8,
  german_quality: 8,
  structure: 8,
  supported: true,
  invented_numbers: false,
  duplicate: false,
};
const row = {
  ...article,
  published: true,
  published_at: date + "T12:00:00Z",
  created_at: "2020-03-01T10:00:00Z",
};
const base = () => ({
  date,
  run: "run1",
  queue: [{ ...topic }],
  history: [],
  held: [],
  queries: async () => [],
  research: async () => evidence,
  verify: async () => true,
  submit: async () => ({ gsc_status: "submitted" }),
  checkpoint: () => {},
  save: () => {},
  ask: async () => {
    throw new Error("unexpected model");
  },
  store: {
    posts: async () => [],
    attempts: async () => [],
    get: async () => row,
    claim: async () => "claimed",
    update: async () => {},
  },
});

test("Berlin publication date follows both DST transitions and ignores creation time", () => {
  assert.equal(berlinDay("2026-03-28T23:00Z"), "2026-03-29");
  assert.equal(berlinDay("2026-03-29T22:00Z"), "2026-03-30");
  assert.equal(berlinDay("2026-10-24T22:00Z"), "2026-10-25");
  assert.equal(berlinDay("2026-10-25T22:59Z"), "2026-10-25");
  assert.equal(berlinDay("2026-10-25T23:00Z"), "2026-10-26");
  assert.equal(today([row], date), row);
  assert.throws(() => today([{ published: true }], date), /database_error/);
  assert.deepEqual(range(new Date("2026-03-29T13:00Z")), { startDate: "2026-03-01", endDate: "2026-03-28" });
});
test("Empty queue refills to 30 unique stable seller questions and respects rejected proposals", async () => {
  const q = [];
  const first = await refill(q, [], new Set());
  assert.equal(first.length, 30);
  assert.equal(new Set(first.map((t) => t.id)).size, 30);
  assert.equal((await refill(q, [], new Set([q[0].id]))).length, 29);
  assert.equal(q.length, 30);
  assert.equal(rank([topic], ["Handel Kundenbindung Verkauf"], [])[0].signal, "gsc_28d");
});
test("Markdown alone determines length, FAQ, required links, and safe rendering", () => {
  assert.ok(checkMarkdown(article, evidence).pass);
  for (const content of [
    "kurz",
    article.content.replace("/sell", "/sellx"),
    article.content.replace("### Frage 1", "Frage 1"),
    article.content + "\n<script>alert(1)</script>",
    article.content + "[X](javascript:alert)",
    article.content.replace(sources[0], "/sell"),
  ]) {
    assert.equal(checkMarkdown({ ...article, content, faq: Array(500).fill("extra") }, evidence).pass, false);
  }
  for (const s of ["../oops", "x;rm", "a/b", "a%2fb", "x\ny", "a".repeat(111)]) assert.throws(() => slug(s));
});
test("Rejected critique permits one repair and stores the second failure privately", async () => {
  let calls = 0;
  const saves = [];
  const result = await draft({
    topic,
    evidence,
    existing: [],
    ask: async () => (++calls % 2 ? article : { ...scores, supported: false }),
    save: (s) => saves.push(s),
  });
  assert.equal(result, null);
  assert.equal(calls, 4);
  assert.equal(saves.at(-1).state, "review");
  assert.equal(saves.at(-1).draft, article);
  assert.equal(saves.filter((s) => s.repairs === 1).length, 1);
});
test("Two rejected topics exhaust the day, a later run cannot call the model", async () => {
  const opt = base();
  let calls = 0;
  opt.ask = async () =>
    !calls++
      ? { choices: opt.queue.slice(0, 2).map(({ id }) => ({ id })) }
      : { ...article, content: "zu kurz" };
  const result = await execute(opt);
  assert.equal(result.attempts, 2);
  assert.equal(result.status, "needs_review");
  assert.equal(calls, 5);
  opt.store.attempts = async () => [
    { day: date, topic_id: "a" },
    { day: date, topic_id: "b" },
  ];
  assert.equal((await execute(opt)).result, "skipped_limit");
  assert.equal(calls, 5);
});
test("Database failures stop before generation and report an error", async () => {
  const opt = base();
  opt.store.posts = async () => {
    throw new Error("database_error");
  };
  assert.equal((await execute(opt)).error_code, "database_error");
});
test("Recover a crash after insert without another model call, even on GSC failure", async () => {
  const opt = base();
  let calls = 0;
  opt.ask = async () => {
    calls++;
    return {};
  };
  opt.store.posts = async () => [row];
  opt.store.attempts = async () => [
    {
      day: date,
      state: "published",
      topic_id: topic.id,
      run_url: "original",
      slug: row.slug,
      metadata: { quality_min: 8 },
    },
  ];
  opt.submit = async () => {
    throw new Error("GSC unavailable");
  };
  const result = await execute(opt);
  assert.equal(result.status, "live");
  assert.equal(result.publication_run_url, "original");
  assert.equal(result.gsc_status, "failed");
  assert.equal(opt.history.length, 1);
  assert.equal(opt.queue[0].published, true);
  assert.equal((await execute(opt)).result, "already_published");
  assert.equal(calls, 0);
  assert.equal(opt.history.length, 1);
  assert.equal(
    (
      await submit(result.url, () => {
        throw new Error();
      })
    ).gsc_status,
    "failed",
  );
});
test("Slug conflict fails closed, no overwrite and no invented history", async () => {
  const opt = base();
  const answers = [{ choices: [{ id: topic.id }] }, article, scores];
  opt.ask = async () => answers.shift();
  opt.store.publish = async () => {
    throw new Error("write_conflict");
  };
  const result = await execute(opt);
  assert.equal(result.error_code, "write_conflict");
  assert.equal(opt.history.length, 0);
  assert.equal(opt.queue[0].published, undefined);
});
test("Transient 404, exact canonical, full body, list and sitemap required", async () => {
  let n = 0;
  const url = SITE + "/blog/" + row.slug;
  const post = { ...row, content: "Der **Text** & mehr" };
  const read = async (u) => {
    if (u === SITE + "/blog") return '<a href="/blog/kundenbindung">Mehr</a>';
    if (u === SITE + "/sitemap.xml") return "<loc>" + url + "</loc>";
    if (!n++) throw new Error("404");
    return (
      '<link rel="canonical" href="' +
      url +
      '"><h1>' +
      post.title +
      '</h1><div class="fd-article">Der <b>Text</b> &amp; mehr</div>'
    );
  };
  assert.equal(await verify(post, read, [0, 0]), true);
  assert.equal(n, 2);
  for (const bad of [url, SITE + "/blog", SITE + "/sitemap.xml"])
    assert.equal(await verify(post, (u) => (u === bad ? "" : read(u)), [0]), false);
  assert.equal(await verify({ ...post, content: "Fremd" }, read, [0]), false);
});
test("A skipped or failed check cannot erase a verified day, private text stays out", () => {
  const original = report(null, {
    status: "live",
    title_de: "Published",
    verified_at: "12:00",
    publication_run_url: "first",
  });
  const later = report(original, { status: "failed", result: "failed", error_code: "database_error" });
  assert.equal(later.status, "live");
  assert.equal(later.last_result, "failed");
  assert.equal(later.publication_run_url, "first");
  const pending = report(null, {
    status: "needs_review",
    title_de: "draft",
    draft: article,
    summary_cs: "private",
  });
  assert.equal(pending.title_de, null);
  assert.equal(pending.summary_cs, null);
  assert.ok(!("draft" in pending));
});
test("Dry run executes the gate without writes", async () => {
  const opt = base();
  const answers = [{ choices: [{ id: topic.id }] }, article, scores];
  opt.ask = async () => answers.shift();
  opt.save = opt.checkpoint = opt.store.claim = opt.store.update = opt.store.publish = () => assert.fail();
  assert.equal((await execute({ ...opt, dry: true })).status, "dry_run");
});

test("Manual publication does not match an unrelated legacy queue item with no ID", async () => {
  const opt = base();
  opt.store.posts = async () => [row];
  opt.queue = [
    {
      title: "Reparaturkosten für die Fräsmaschine",
      branche: "Maschinenbau",
      intent: "bewerten",
      published: false,
    },
  ];
  const result = await execute(opt);
  assert.equal(result.status, "live");
  assert.equal(opt.history[0].branche, null);
  assert.equal(opt.history[0].topic_id, null);
  assert.equal(opt.queue[0].published, false);
  assert.equal(result.publication_run_url, null);
});
test("Metrics survive masking of single braces in a multiline GitHub secret", () => {
  const daily = report(null, { status: "failed", error_code: "database_error" });
  const log = metrics(daily).replace(/[{}]/g, "***");
  const parsed = Object.fromEntries(JSON.parse(log));
  assert.equal(parsed.error_code, "database_error");
  assert.equal(parsed.status, "failed");
  assert.equal(parsed.date, date);
});
