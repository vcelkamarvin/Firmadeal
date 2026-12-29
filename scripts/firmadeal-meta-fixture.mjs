import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { stripTypeScriptTypes } from "node:module";
const root = fileURLToPath(new URL("../",import.meta.url));
export async function buildMetaFixture() {
  const dir = await mkdtemp(join(tmpdir(),"fd-meta-"));
  const names = {"guide":"src/lib/meta/guide.ts","client":"src/lib/meta/client.ts","server":"src/lib/meta/server.ts","guide-checkout":"src/lib/guide-checkout.ts","book-metadata":"src/lib/book-metadata.ts"};
  for (const [name,file] of Object.entries(names)) {
    const js = stripTypeScriptTypes(await readFile(join(root,file),"utf8"),{mode:"strip"})
      .replace(/from ["'](?:\.\.\/|\.\/)(guide|guide-checkout)["']/g, 'from "./$1.mjs"');
    await writeFile(join(dir,name+".mjs"),js);
  }
  const load = name => import(pathToFileURL(join(dir,name+".mjs")).href);
  return {dir,load,close:()=>rm(dir,{recursive:true,force:true})};
}
export const mockEnv = {
  VERCEL_ENV:"production",FD_META_MODE:"live",FD_META_REVIEWED:"yes",
  FD_META_DATASET_ID:"123456789",FD_META_CAPI_TOKEN:"fixture-not-a-token",
  FD_META_SIGNING_KEY:"fixture-signing-key-only-32-characters",
  FD_META_GRAPH_VERSION:"v27.0",
};
