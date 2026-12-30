import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import { createClient } from "@supabase/supabase-js";
import ts from "typescript";
import * as tools from "../src/data/firmadeal/blog-tools.ts";
const {blogTools} = tools;

const require = createRequire(import.meta.url);

// Exercise the actual page markup against a local Supabase response, with no network calls.
function fixture(published) {
  let lookups = 0;
  const db = createClient("https://example.invalid", "test", {global: {fetch: async input => {
    const { pathname, searchParams } = new URL(input);
    assert.equal(pathname, "/rest/v1/blog_posts");
    assert.equal(searchParams.get("published"), "eq.true");
    if (searchParams.get("select") === "slug") {
      lookups++;
      assert.equal(searchParams.get("slug"), `in.(${blogTools.map(tool => tool.slug).join(",")})`);
      return published ? Response.json(published.map(({slug}) => ({slug}))) : new Response(null, {status: 403});
    }
    const post = {id: 1, title: "Aktueller Artikel", slug: blogTools[0].slug, category: "verkauf"};
    return Response.json([post], {headers: {"content-range": "0-0/30"}});
  }}});
  const mocks = {
    "@/data/firmadeal/blog-tools": tools,
    "@/lib/firmadeal-db": {publicDatabase: () => db},
    "@/components/firmadeal/SellerOffer": {SellerPackage: () => null},
    "react": {...require("react"), cache: fn => fn},
    "../sale-shell.css": {},
  };
  function load(path) {
    const source = readFileSync(new URL(`../src/${path}`, import.meta.url), "utf8");
    const {outputText} = ts.transpileModule(source, {fileName: path, compilerOptions: {
      target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
    }});
    const result = {};
    new Function("exports", "require", outputText)(result, name => mocks[name] ?? require(name));
    return result;
  }
  mocks["@/lib/firmadeal-seo"] = load("lib/firmadeal-seo.ts");
  mocks["@/data/firmadeal/blog-revisions"] = load("data/firmadeal/blog-revisions.ts");
  mocks["@/components/firmadeal/SellerGuides"] = load("components/firmadeal/SellerGuides.tsx");
  mocks["@/lib/firmadeal-blog"] = load("lib/firmadeal-blog.ts");
  const blog = load("app/blog/page.tsx").default;
  const seller = load("app/unternehmen-verkaufen/page.tsx").default;
  return {
    blog: async (params = {}) => renderToStaticMarkup(await blog({searchParams: Promise.resolve(params)})),
    seller: async () => renderToStaticMarkup(await seller()),
    lookups: () => lookups,
    lastModified: mocks["@/lib/firmadeal-blog"].blogLastModified,
  };
}

test("seller and first blog page link to each published guide once, even when it is already in the feed", async () => {
  const app = fixture(blogTools);
  for (const html of [await app.seller(), await app.blog()]) {
    for (const {slug} of blogTools) assert.equal(html.split(`href="/blog/${slug}"`).length, 2);
  }
  assert.doesNotMatch(await app.blog({seite: "2"}), /seller-guides-title/);
  assert.doesNotMatch(await app.blog({thema: "kaufen"}), /seller-guides-title/);
  assert.equal(app.lookups(), 2);
});

test("unpublished guides are omitted and a database failure keeps the seller page usable", async () => {
  const html = await fixture([blogTools[1]]).seller();
  assert.ok(html.includes(blogTools[1].slug));
  assert.ok(!html.includes(blogTools[0].slug));
  assert.ok(!html.includes(blogTools[2].slug));
  const failed = await fixture(null).seller();
  assert.doesNotMatch(failed, /seller-guides-title/);
  assert.match(failed, /href="\/sell"/);
});


test("worksheet publication dates affect only the targeted guides, respecting later edits", () => {
  const {lastModified} = fixture(blogTools);
  const old = "2026-07-04T00:00:00.000Z";
  const recent = "2027-01-03T00:00:00.000Z";
  for (const {slug} of blogTools) {
    assert.equal(lastModified(slug, null, old), new Date(tools.blogToolsUpdated).toISOString());
    assert.equal(lastModified(slug, recent, old), recent);
  }
  assert.equal(lastModified("other-post", null, old), old);
});
