import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
for (const path of ['ebook','ebook/kostenlos','kaufguide','kaufguide/kostenlos','us/seller-guide','us/seller-guide/free','us/buyer-guide/free','us/buyer-guide/start']) {
  test("Guide route /"+path, () => {
    const source=readFileSync("src/app/"+path+"/page.tsx","utf8");
    assert.match(source,/export default/);
    assert.match(source,/bookMeta/);
    assert(!source.includes('notFound('));
  });
}
test("Source PDFs stay private", () => {
  for (const name of ["us48.bin","de48.bin","buyer-de.ts","buyer-us.ts"]) assert(existsSync("src/lib/"+name));
  assert(!existsSync("public/ebook-de/Firma-verkaufen.pdf"));
});
