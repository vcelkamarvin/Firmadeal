import { berlinDay } from "./blog-report.mjs";
import { brief, SITE } from "./content-config.mjs";
import { rank, refill, usable } from "./blog-topics.mjs";
import { slug } from "./blog-web.mjs";
import { runQualityGate } from "./quality-gate.mjs";

const category = { verkaufen: "verkauf", bewerten: "bewertung", nachfolge: "nachfolge", ablauf: "ratgeber" };
const safeText = (value) =>
  typeof value === "string" &&
  /^[;:\p{L}\p{M}\d .,?!„“()–—%€-]{3,260}$/u.test(value) &&
  !/\d{7}|https|www\./i.test(value)
    ? value
    : null;
const errorCode = (e) =>
  /^(?:database_error|write_conflict|model_[a-z0-9_]+|sources_unavailable|link_failed|invalid_slug|publication_unknown|queue_empty|topic_selection_failed)$/.test(
    e?.message,
  )
    ? e.message
    : "generation_failed";
export function today(posts, date) {
  if (posts.some((p) => p.published && !p.published_at)) throw new Error("database_error");
  return posts.find((p) => p.published && berlinDay(p.published_at) === date);
}

export async function draft({ topic, evidence, existing, ask, save }) {
  const instructions = brief(topic, evidence);
  let prompt = instructions;
  for (let repairs = 0; repairs <= 1; repairs++) {
    if (repairs) await save({ repairs });
    const article = await ask(prompt, 7400);
    const validReport = [article?.reason_cs, article?.summary_cs, article?.seller_takeaway_cs].every(
      safeText,
    );
    const gate = validReport
      ? await runQualityGate({ article, topic, evidence, existing, ask })
      : {
          pass: false,
          reason:
            "reason_cs, summary_cs und seller_takeaway_cs sind jeweils ein kurzer tschechischer Satz ohne Sonderzeichen (max. 260 Zeichen).",
        };
    if (gate.pass) return { article, gate };
    await save({ draft: article, reason: gate.reason, ...(repairs ? { state: "review" } : {}) });
    prompt =
      instructions +
      "\nKorrigiere gezielt den folgenden Entwurf und gib den vollständigen Artikel erneut als JSON aus. Kritik: " +
      gate.reason +
      "\nEntwurf: " +
      JSON.stringify(article);
  }
  return null;
}

export async function execute({
  store,
  date,
  run,
  queue,
  history,
  held,
  ask,
  research,
  queries,
  submit,
  verify,
  save,
  checkpoint,
  previous = {},
  dry = false,
}) {
  const state = { status: "running", result: "started" };
  const update = (patch) => {
    Object.assign(state, patch);
    if (!dry) checkpoint(state);
    return state;
  };
  let active;
  try {
    const posts = await store.posts();
    const attempts = await store.attempts();
    const daily = attempts.filter((a) => a.day === date);
    for (const t of queue)
      if (attempts.some((a) => a.topic_id === t.id && a.state === "published")) t.published = true;
    const blocked = new Set(
      attempts
        .filter((a) => a.day === date || ["review", "published"].includes(a.state))
        .map((a) => a.topic_id),
    );
    const existing = today(posts, date);
    const archive = [...history, ...posts, ...held];
    // Repair missing commits from durable releases, including past days.
    for (const p of posts
      .filter((p) => p.published)
      .sort((a, b) => a.published_at.localeCompare(b.published_at))) {
      if (history.some((h) => h.slug === p.slug)) continue;
      const a = attempts.find((a) => a.slug === p.slug && a.state === "published");
      if (!a && history[0] && p.published_at < history[0].date && p !== existing) continue;
      const t = a?.topic_id ? queue.find((t) => t.id === a.topic_id) : null;
      if (t) t.published = true;
      history.push({
        slug: slug(p.slug),
        title: p.title,
        date: p.published_at,
        topic_id: a?.topic_id ?? null,
        branche: t?.branche ?? null,
        intent: t?.intent ?? null,
        score: a?.metadata?.quality_min ?? null,
      });
    }
    const persist = () => {
      const queue_remaining = usable(queue, archive, blocked).length;
      update({ queue_remaining, attempts: daily.length });
      if (!dry) save(queue, history);
    };
    let pool;
    try {
      pool = await refill(queue, archive, blocked, existing || daily.length >= 2 ? null : ask);
    } finally {
      persist();
    }

    const finish = async (record, result) => {
      if (!record) throw new Error("publication_unknown");
      const post = await store.get(slug(record.slug));
      if (
        !post?.published ||
        !post.published_at ||
        berlinDay(post.published_at) !== date ||
        post.slug !== record.slug
      )
        throw new Error("publication_unknown");
      const attempt = (await store.attempts()).find(
        (a) => a.day === date && a.slug === post.slug && a.state === "published",
      );
      const topic = attempt && queue.find((t) => t.id === attempt.topic_id);
      const meta = attempt?.metadata || {};
      update({
        status: "pending_verification",
        published_at: post.published_at,
        publication_run_url: attempt?.run_url ?? null,
        result,
      });
      if (topic) topic.published = true;
      if (!history.some((h) => h.slug === post.slug))
        history.push({
          slug: post.slug,
          title: post.title,
          date: post.published_at,
          topic_id: topic?.id ?? null,
          branche: topic?.branche ?? null,
          intent: topic?.intent ?? null,
          score: meta.quality_min ?? null,
        });
      persist();
      if (!(await verify(post)))
        return update({ error_code: "public_verification_pending", result: "pending_verification" });
      const url = SITE + "/blog/" + post.slug;
      const publication = {
        status: "live",
        verified_at: new Date().toISOString(),
        url,
        title_de: post.title,
        quality_min: meta.quality_min,
        keyword_de: meta.keyword_de,
        signal: meta.signal,
        reason_cs: meta.reason_cs,
        summary_cs: meta.summary_cs,
        seller_takeaway_cs: meta.seller_takeaway_cs,
      };
      update(publication);
      if (previous.url === url && previous.gsc_status === "submitted")
        return update({ gsc_status: "submitted", index_status: previous.index_status });
      if (!dry) {
        try {
          update(await submit(url));
        } catch {
          update({ gsc_status: "failed" });
        }
      }
      return state;
    };
    if (existing) return await finish(existing, "already_published");
    if (daily.length >= 2)
      return update({ status: "needs_review", result: "skipped_limit", error_code: "daily_topic_limit" });
    if (!pool.length) throw new Error("queue_empty");
    const evidence = await research();
    const ranked = rank(pool, await queries(), history);
    const titles = [...new Set([...history, ...posts.filter((p) => p.published)].map((p) => p.title))];
    const skipTitles = new Set(held.map((t) => t.title));
    for (const t of queue) if (blocked.has(t.id)) skipTitles.add(t.title);
    const selection = await ask(
      `Wähle die zwei besten unterschiedlichen Themen für deutsche Verkäufer, in Prioritätsreihenfolge. Vermeide gleiche Suchabsichten trotz anderer Titel. Nur bei eindeutig neuem Nutzen dieselbe Branche. Bevorzuge konkrete Fragen zur Bewertung, Unterlagen oder Übergabe, für die die IHK-Quellen zu Ertragswert und Kaufpreis passen. Berücksichtige die Vorsortierung nach GSC-Signalen und Aktualität. Antworte als JSON {"choices":[{"id":"exakte id","keyword":"3 bis 7 deutsche Suchwörter ohne Namen, keine ganze Frage"}]}. Archiv und bereits reservierte Themen: ${JSON.stringify([...titles, ...skipTitles])}. Vorschläge: ${JSON.stringify(ranked)}`,
    );
    const used = new Set();
    for (const choice of (selection?.choices || []).slice(0, 2)) {
      const topic = ranked.find((t) => t.id === choice.id);
      if (!topic || used.has(topic.id) || daily.length >= 2) continue;
      used.add(topic.id);
      const keyword =
        safeText(choice.keyword) && choice.keyword.split(/\s+/).length <= 9 ? choice.keyword : topic.title;
      if (!dry) {
        const claim = await store.claim(date, topic.id, run);
        if (claim === "published") return await finish(today(await store.posts(), date), "already_published");
        if (claim === "limit")
          return update({ status: "needs_review", result: "skipped_limit", error_code: "daily_topic_limit" });
        if (claim === "duplicate") continue;
        if (claim !== "claimed") throw new Error("database_error");
        active = topic.id;
      }
      blocked.add(topic.id);
      daily.push({ topic_id: topic.id });
      persist();
      const generated = await draft({
        topic: { ...topic, keyword_de: keyword },
        evidence,
        existing: [...titles, ...skipTitles],
        ask,
        save: (patch) => (dry ? undefined : store.update(date, topic.id, patch)),
      });
      if (!generated) {
        active = null;
        skipTitles.add(topic.title);
        continue;
      }
      const { article, gate } = generated;
      const row = {
        slug: slug(article.slug),
        title: article.title,
        excerpt: article.excerpt,
        content: article.content,
        category: category[topic.intent],
        reading_time_minutes: Math.max(3, Math.round(article.content.split(/\s+/).length / 200)),
      };
      const reason =
        topic.signal === "gsc_28d"
          ? "Téma navazuje na dotazy v Search Console. "
          : "V archivu tato otázka chyběla. ";
      const meta = {
        quality_min: gate.min,
        keyword_de: keyword,
        signal: topic.signal,
        reason_cs: reason + safeText(article.reason_cs),
        summary_cs: safeText(article.summary_cs),
        seller_takeaway_cs: safeText(article.seller_takeaway_cs),
      };
      if (dry) return update({ status: "dry_run", result: "passed", quality_min: gate.min });
      const result = await store.publish(date, topic.id, row, meta);
      active = null;
      if (result === "published") return await finish(today(await store.posts(), date), "already_published");
      if (result !== "inserted") throw new Error("publication_unknown");
      return await finish(row, "published");
    }
    if (!used.size) throw new Error("topic_selection_failed");
    return update({ status: "needs_review", result: "rejected", error_code: "quality_rejected" });
  } catch (e) {
    const code = errorCode(e);
    if (active) {
      try {
        await store.update(date, active, { state: "error", reason: code });
      } catch {
        /* An insert may already have committed. */
      }
    }
    return update({
      status: state.status === "pending_verification" ? state.status : "failed",
      result: "failed",
      error_code: code,
    });
  }
}
