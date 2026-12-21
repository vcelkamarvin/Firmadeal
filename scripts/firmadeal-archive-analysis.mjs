import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";

const modes = new Set(["dry-run", "pilot", "batch", "resume", "retry-failed", "rollback"]);
const pilots = new Set([
  "dad2c5f0-a2cc-4d29-81eb-5423389a239d",
  "8b8c23db-29e5-45cb-aca7-1ca7348d6896",
  "47c7ca9c-251b-4003-83e1-07cbb2c57a28",
]);
const { values, positionals: [mode] } = parseArgs({
  allowPositionals: true,
  options: { out: { type: "string" }, inventory: { type: "string" } },
});
if (!modes.has(mode) || !values.out) throw new Error("Usage: node scripts/firmadeal-archive-analysis.mjs MODE --out workspace [--inventory archive.json]");
await mkdir(values.out, { recursive: true });
const filename = join(values.out, "archive-analysis-v2-run.json");
const csvPath = join(values.out, "archive-analysis-v2.csv");
async function optionalRead(path) {
  try { return JSON.parse(await readFile(path, "utf8")); }
  catch (error) { if (error.code !== "ENOENT") throw error; return null; }
}
async function save(path, text) {
  const tmp = `${path}.tmp`;
  await writeFile(tmp, text);
  await rename(tmp, path);
}
async function inventory() {
  if (values.inventory) return JSON.parse(await readFile(values.inventory, "utf8"));
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Provide a public archive JSON export or the public Supabase URL and anon key.");
  const endpoint = new URL("/rest/v1/firmadeal_public_listing_archive", url);
  endpoint.searchParams.set("select", "id,category,country,region,description,images,employees_range,revenue_range,updated_at");
  endpoint.searchParams.set("order", "id");
  const rows = [];
  for (let offset = 0; ; offset += 100) {
    endpoint.searchParams.set("offset", String(offset));
    endpoint.searchParams.set("limit", "100");
    const response = await fetch(endpoint, { headers: { apikey: key }, signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error(`Public archive inventory unavailable (HTTP ${response.status})`);
    const page = await response.json();
    rows.push(...page);
    if (page.length < 100) return rows;
  }
}

const csv = rows => {
  const columns = ["id", "state", "subsector", "geography_level", "region", "source_count", "charts", "photos",
    "photo_provenance", "publication_scope", "missing", "cost_eur", "availability", "version"];
  const quote = value => '"' + String(value ?? "").replace(/"/g, '""') + '"';
  return [columns.join(","), ...rows.map(row => columns.map(key => quote(row[key])).join(","))].join("\n") + "\n";
};

if (mode === "rollback") {
  const previous = await optionalRead(`${filename}.previous`);
  if (!previous) throw new Error("No earlier local batch state is available.");
  await save(filename, JSON.stringify(previous, null, 2));
  await save(csvPath, csv(previous));
  console.log(`Restored previous local run with ${previous.length} records. Deployment untouched.`);
  process.exit(0);
}

const source = await inventory();
const notes = await optionalRead(new URL("../src/data/firmadeal/archive-analysis-v2.json", import.meta.url));
const noteById = new Map(notes.map(note => [note.id, note]));
if (noteById.size !== notes.length || new Set(source.map(row => row.id)).size !== source.length) throw new Error("Duplicate listing ID.");
const prior = await optionalRead(filename);
const priorById = new Map((prior ?? []).map(row => [row.id, row]));
const candidateRows = mode === "pilot" ? source.filter(row => pilots.has(row.id)) : source;
const allowedEvidence = new Set(["original-title", "original-description"]);
const statuses = new Map();
const rows = candidateRows.map(item => {
  const note = noteById.get(item.id);
  const version = `${item.updated_at}|v2.1|2026-12-21`;
  const previous = priorById.get(item.id);
  if (mode === "resume" && previous?.state === "approved" && previous.version === version) return previous;
  if (mode === "retry-failed" && previous && previous.state !== "failed" && previous.version === version) return previous;
  const charts = pilots.has(item.id) ? 1 : 0;
  const photos = Array.isArray(item.images) ? item.images.length : Number(item.photos ?? 0);
  const missing = [];
  if (!item.description) missing.push("no_public_description");
  if (!item.employees_range) missing.push("no_public_team_size");
  if (!item.revenue_range) missing.push("no_public_revenue");
  if (!photos) missing.push("no_original_photo");
  if (!charts) missing.push("no_verified_local_series");
  if (!note) missing.push("no_editorial_note");
  const stable = note && Date.parse(note.version) === Date.parse(item.updated_at);
  const valid = stable && note.evidenceIds.length && note.evidenceIds.every(id => allowedEvidence.has(id)) &&
    (!note.evidenceIds.includes("original-description") || !!item.description) && note.questions.length <= 3 &&
    [note.shortTitle, note.summary, note.model, note.risk, ...note.questions].every(text =>
      typeof text === "string" && text.trim().length && !/https?:\/\/|[\w.%+-]+@[\w.-]+\.[a-z]{2,}|[€$]|\b\d+\s*%/i.test(text));
  const state = !note ? "blocked" : !stable ? "stale" : !valid ? "failed" : mode === "dry-run" ? "draft" : "approved";
  return { id: item.id, state, subsector: note?.shortTitle ?? item.category, geography_level: charts === 0
    ? item.region ? "public_region" : "country" : item.country === "DE" && item.region === "Schleswig-Holstein" ? "state" : "city",
  region: item.region ?? item.country, source_count: valid ? 1 + charts : 0, charts: valid ? charts : 0, photos,
  photo_provenance: photos ? "original_public_archive" : "none", publication_scope: "archive_only",
  missing: missing.join("|"), cost_eur: "0.00", availability: "unconfirmed", version };
});

for (const row of rows) statuses.set(row.state, (statuses.get(row.state) ?? 0) + 1);
if (mode !== "dry-run") {
  if (prior) await save(`${filename}.previous`, JSON.stringify(prior, null, 2));
  await save(filename, JSON.stringify(rows, null, 2));
  await save(csvPath, csv(rows));
}
console.log(JSON.stringify({ mode, eligibleArchive: source.length, processed: rows.length, states: Object.fromEntries(statuses),
  sourceRequests: values.inventory ? 0 : Math.floor(source.length / 100) + 1, providerRequests: 0, costEur: 0 }));
if (statuses.has("failed")) process.exitCode = 1;
