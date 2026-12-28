import "./sync.mjs";
import { cpSync, existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const target = process.argv[2] || mkdtempSync(join(tmpdir(), "dealovr-"));
if (process.argv[2]) {
  const link = join(target, ".vercel/project.json");
  if (
    !existsSync(link) ||
    JSON.parse(readFileSync(link)).projectId !==
      "prj_GGtdyF7pYWFcohCyg0l5uIvq2GVM"
  )
    throw Error("Target must be linked to the dedicated Dealovr project");
}
for (const file of [
  "app",
  "public",
  "core",
  "shared",
  "package.json",
  "package-lock.json",
  "next.config.mjs",
  "tsconfig.json",
  "vercel.json",
  "sync.mjs",
])
  cpSync(file, join(target, file), { recursive: true });
const guide="private/edition/Selling-Your-Business.pdf";
if(existsSync(guide)) cpSync(guide,join(target,guide));
console.log(target);
