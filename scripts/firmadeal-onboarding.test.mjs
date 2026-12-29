import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import ts from "typescript";
import postcss from "postcss";
import { selectHomeListings } from "../src/lib/firmadeal-home-listings.ts";
import { safeReturn } from "../src/lib/firmadeal-input.ts";
import { isSellerDraftReturn } from "../src/lib/seller-draft-return.ts";

const source = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const inventory = (length, archived = false) => Array.from({ length }, (_, index) => ({ id: String(index + 1), archived }));

test("home takes the first eight current listings in the original order", () => {
  const current = inventory(12);
  assert.deepEqual(selectHomeListings(current, []), current.slice(0, 8));
});

test("home prefers active listings and fills with distinct, marked archive records", () => {
  const current = inventory(3);
  const archives = inventory(12, true);
  assert.deepEqual(selectHomeListings([...current, current[0]], [...archives, archives[0]]),
    [...current, ...archives.slice(3, 8)]);
});

test("home keeps archival provenance at zero current and never pads low inventory", () => {
  const archives = inventory(12, true);
  assert.deepEqual(selectHomeListings([], archives), archives.slice(0, 8));
  assert.deepEqual(selectHomeListings([], [archives[0], archives[0]]), [archives[0]]);
  assert.deepEqual(selectHomeListings([], []), []);
});

test("home CSS defines a four, two and one column grid", () => {
  const columns = [];
  postcss.parse(source("src/app/homepage.css")).walkRules(".fd-seller-home .fd-home-listing-grid", rule => {
    rule.walkDecls("grid-template-columns", declaration => columns.push([rule.parent.params, declaration.value]));
  });
  assert.deepEqual(columns, [
    [undefined, "repeat(4, minmax(0, 1fr))"],
    ["(max-width: 820px)", "repeat(2, minmax(0, 1fr))"],
    ["(max-width: 540px)", "minmax(0, 1fr)"],
  ]);
});

test("callback preserves the seller draft and leaves other login flows alone", async () => {
  const require = createRequire(import.meta.url);
  const js = ts.transpileModule(source("src/app/auth/callback/route.ts"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  const loaded = { exports: {} };
  const cookieStore = { getAll: () => [] };
  let authError = { message: "Invalid code" };
  const dependencies = {
    "@/lib/seller-draft-return": { isSellerDraftReturn },
    "@/lib/firmadeal-input": { safeReturn },
    "@supabase/ssr": { createServerClient: () => ({ auth: { exchangeCodeForSession: async () => ({ error: authError }) } }) },
    "next/headers": { cookies: async () => cookieStore },
    "next/server": { NextResponse: { redirect: value => new URL(value) } },
  };
  new Function("require", "module", "exports", js)(name => dependencies[name] ?? require(name), loaded, loaded.exports);
  const draft = "/sell?entwurf=example&schritt=3&wieder=local";
  function callback(next) {
    const url = new URL("https://firmadeal.test/auth/callback?code=fixture");
    url.searchParams.set("next", next);
    return loaded.exports.GET({ url: url.href }).then(response => new URL(response.headers.get("location"),url.origin));
  }
  const retry = await callback(draft);
  assert.equal(retry.pathname, "/login");
  assert.equal(retry.searchParams.get("error"), "auth_callback_failed");
  assert.equal(retry.searchParams.get("redirect"), draft);
  for (const unrelated of ["/seller", "/us/seller-guide", "/ebook", "//other.test/sell"]) {
    assert.equal((await callback(unrelated)).searchParams.has("redirect"), false);
  }
  authError = null;
  assert.equal((await callback(draft)).href, "https://firmadeal.test" + draft);
});

test("the marketplace homepage does not promote guides, campaign routes remain available", () => {
  for (const file of ["src/app/page.tsx","src/components/firmadeal/Header.tsx","src/components/Footer.tsx"]) {
    assert.doesNotMatch(source(file), /fd-home-books|#e-books|["]\/(?:ebook|kaufguide|us\/(?:buyer|seller)-guide)\b/i);
  }
  for (const route of ["ebook", "ebook/kostenlos", "kaufguide", "kaufguide/kostenlos",
                       "us/seller-guide", "us/seller-guide/free", "us/buyer-guide/start", "us/buyer-guide/free"]) {
    assert.ok(source("src/app/" + route + "/page.tsx").includes("bookMeta"));
  }
});
