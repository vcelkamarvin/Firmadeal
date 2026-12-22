import fs from "node:fs";
import { execute } from "./blog-run.mjs";
import { blogStore } from "./blog-db.mjs";
import { date, run, current, checkpoint } from "./blog-report.mjs";
import { ask } from "./blog-model.mjs";
import { research, verify } from "./blog-web.mjs";
import { queries, submit } from "./gsc-submit.mjs";

const dry = process.argv.includes("--dry-run");
if (!dry && (!run || process.env.GITHUB_REF !== "refs/heads/main"))
  throw new Error("Use --dry-run outside main Actions");
const read = (file) => JSON.parse(fs.readFileSync("content/" + file + ".json", "utf8"));
const save = (queue, history) => {
  for (const [file, data] of [
    ["queue", queue],
    ["published", history],
  ]) {
    fs.writeFileSync("content/" + file + ".json", JSON.stringify(data, null, 2));
  }
};
const reviews = fs.existsSync("content/needs-review")
  ? fs.readdirSync("content/needs-review").filter((f) => f.endsWith(".json"))
  : [];
const held = reviews.flatMap((name) => {
  const { article, niche } = read("needs-review/" + name.slice(0, -5));
  return [niche, { title: article.title, slug: article.slug }];
});
const store = blogStore();
const result = await execute({
  store,
  date,
  run,
  queue: read("queue"),
  history: read("published"),
  held,
  ask,
  research,
  queries,
  submit,
  verify,
  save,
  checkpoint,
  previous: dry ? {} : current(),
  dry,
});
console.log(
  "Blog",
  result.status,
  result.result,
  result.error_code ?? "",
  "remaining",
  result.queue_remaining,
  "quality",
  result.quality_min ?? "-",
);
if (!["live", "dry_run"].includes(result.status)) process.exitCode = 1;
