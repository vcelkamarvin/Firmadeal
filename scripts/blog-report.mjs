import fs from "node:fs";
import { pathToFileURL } from "node:url";

export const berlinDay = (d) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" }).format(new Date(d));
const env = process.env;
export const date = env.BLOG_DAY || berlinDay(Date.now());
export const run = env.GITHUB_RUN_ID
  ? "https://github.com/" + env.GITHUB_REPOSITORY + "/actions/runs/" + env.GITHUB_RUN_ID
  : null;
const file = (env.RUNNER_TEMP || "/tmp") + "/blog-" + date + "-" + env.GITHUB_RUN_ID + ".json";
export const checkpoint = (state) => fs.writeFileSync(file, JSON.stringify(state), { mode: 0o600 });
export const current = () => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {});
const fields =
  "published_at verified_at title_de url keyword_de reason_cs summary_cs seller_takeaway_cs quality_min queue_remaining gsc_status index_status publication_run_url error_code next_retry_at signal attempts".split(
    " ",
  );
export function report(previous, state, now = new Date()) {
  const base = Object.fromEntries(fields.map((k) => [k, state[k] ?? null]));
  const live = previous?.status === "live" && previous.date === date && previous.verified_at;
  const keep = live && state.status !== "live";
  if (keep) for (const k of fields) base[k] = previous[k] ?? null;
  if (live && previous.url === base.url) {
    base.publication_run_url ||= previous.publication_run_url;
    base.verified_at = previous.verified_at;
    if (previous.gsc_status === "submitted") {
      base.gsc_status = "submitted";
      base.index_status ??= previous.index_status;
    }
  }
  const status = keep ? "live" : state.status || "failed";
  if (status !== "live") {
    for (const k of [
      "title_de",
      "url",
      "keyword_de",
      "reason_cs",
      "summary_cs",
      "seller_takeaway_cs",
      "signal",
      "verified_at",
    ])
      base[k] = null;
  }
  const retry = ["05:17", "06:37", "11:23", "14:47"]
    .map((t) => new Date(date + "T" + t + ":00Z"))
    .find((d) => d > now);
  base.next_retry_at = status === "live" || status === "needs_review" ? null : (retry?.toISOString() ?? null);
  return {
    ...base,
    date,
    status,
    updated_at: now.toISOString(),
    last_run_url: run,
    last_result: state.result ?? status,
    last_error_code: state.error_code ?? null,
  };
}

export function metrics(daily) {
  const keys = [
    "date",
    "status",
    "last_result",
    "error_code",
    "last_error_code",
    "next_retry_at",
    "attempts",
    "queue_remaining",
    "quality_min",
    "gsc_status",
    "index_status",
    "url",
    "publication_run_url",
    "last_run_url",
  ];
  return JSON.stringify(keys.map((key) => [key, daily[key] ?? null]));
}

async function writeReport(state) {
  const endpoint =
    "https://api.github.com/repos/" + env.GITHUB_REPOSITORY + "/contents/daily/" + date + ".json";
  const headers = {
    Authorization: "Bearer " + env.GH_TOKEN,
    Accept: "application/vnd.github+json",
    "User-Agent": "firmadeal-blog",
  };
  for (let i = 0; i < 3; i++) {
    const read = await fetch(endpoint + "?ref=blog-reports", { headers, signal: AbortSignal.timeout(15000) });
    if (!read.ok && read.status !== 404) throw new Error("report_read_" + read.status);
    const old = read.ok ? await read.json() : {};
    const previous = old.content && JSON.parse(Buffer.from(old.content, "base64").toString());
    const daily = report(previous, state);
    const content = Buffer.from(JSON.stringify(daily, null, 2) + "\n").toString("base64");
    const put = await fetch(endpoint, {
      method: "PUT",
      headers,
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify({
        branch: "blog-reports",
        sha: old.sha,
        content,
        message: "Blog " + date + " · " + daily.status + " [skip ci]",
      }),
    });
    if (put.ok) return daily;
    if (![409, 422].includes(put.status)) throw new Error("report_write_" + put.status);
  }
  throw new Error("report_conflict");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const start = process.argv[2] === "start";
  const state = start ? { status: "running", result: "started" } : current();
  if (!start && (!state.status || state.status === "running"))
    Object.assign(state, { status: "failed", result: "failed", error_code: "workflow_interrupted" });
  if (env.COMMIT_RESULT === "failure") {
    state.result = "history_failed";
    state.error_code ||= "history_commit_failed";
  }
  let daily = report(null, state);
  try {
    daily = await writeReport(state);
    if (start) checkpoint(daily);
  } catch {
    daily.last_error_code = "report_write_failed";
    process.exitCode = 1;
  } finally {
    // GitHub masks standalone braces from multiline secrets. A JSON array of
    // key/value pairs remains parseable in the downloaded log (Object.fromEntries).
    if (!start) console.log("BLOG_RUN_METRICS " + metrics(daily));
  }
}
