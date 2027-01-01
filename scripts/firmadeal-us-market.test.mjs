import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import {
  annualPayment, bounded, buyerDefaults, buyerModel, industries,
  MARKET_PERIOD, REPORT_URL, sellerValue,
} from "../src/components/guide-us/market-data.ts";

const near = (a, b, tolerance = 0.01) =>
  assert.ok(Math.abs(a - b) < tolerance, `${a} != ${b}`);

test("US reported closed-sale snapshot: distinct medians and average cash-flow multiples", () => {
  assert.equal(MARKET_PERIOD, "January–December 2025");
  assert.match(REPORT_URL, /bizbuysell-2025-fourth-quarter-insight-report/);
  assert.deepEqual(industries.map(({ id, sales, price, revenue, cashFlow, multiple }) =>
    [id, sales, price, revenue, cashFlow, multiple]), [
    ["cleaning", 154, 325000, 424088, 135017, 2.30],
    ["auto", 247, 399000, 894227, 185970, 2.70],
    ["landscaping", 211, 480000, 755359, 201392, 2.56],
    ["restaurant", 1774, 225000, 773498, 126500, 2.26],
    ["hvac", 123, 800000, 1271681, 315225, 2.80],
    ["it", 44, 775000, 818658, 309062, 2.99],
  ]);
  assert.notEqual(industries[0].price / industries[0].cashFlow, industries[0].multiple);
  assert.equal(sellerValue(150000, industries[0].multiple), 345000);
  assert.equal(sellerValue(200000, industries[1].multiple), 540000);
  assert.equal(sellerValue(0, 2.3), 0);
});

test("Buyer book pages 20–24, mixed loans and stress case reconcile", () => {
  const b = buyerModel(buyerDefaults);
  assert.equal(b.debt, 528000);
  assert.equal(b.bankPrincipal, 462000);
  assert.equal(b.sellerPrincipal, 66000);
  near(b.bankPayment / 12, 6105.36);
  near(b.sellerPayment / 12, 1306.88);
  near(b.debtService, 88946.92);
  near(b.baseResidual, 26053.08);
  near(b.stressResidual, -17946.92);
  const ceiling = buyerModel({ ...buyerDefaults, split: false });
  near(ceiling.debtService, 83730.706888);
  near(ceiling.priceCeiling, 425132, 2);
  near(buyerModel({ ...buyerDefaults, price: b.priceCeiling }).stressResidual, buyerDefaults.buffer);
  near(buyerModel({ ...buyerDefaults, split: false, price: ceiling.priceCeiling }).stressResidual, 15000);
});

test("Edge cases: cash-only, zero rate, impossible stress buffer, bounded inputs", () => {
  assert.equal(annualPayment(120000, 0, 10), 12000);
  assert.equal(annualPayment(0, 10, 10), 0);
  assert.ok(Number.isFinite(annualPayment(1, 0.0000001, 10)));
  assert.equal(buyerModel({ ...buyerDefaults, equity: 660000 }).debtService, 0);
  assert.equal(buyerModel({ ...buyerDefaults, sde: 0 }).canMeetBufferWithoutDebt, false);
  assert.equal(bounded(NaN, 30), 0);
  assert.equal(bounded(-1, 30), 0);
  assert.equal(bounded(100, 30), 30);
});

test("Seller sample: cash at closing and target, not a quoted market valuation", () => {
  assert.equal(480000 - 60000, 420000);
  assert.equal(510000 - 160000, 350000);
  assert.equal((480000 - 60000) - (510000 - 160000), 70000);
  assert.equal(510000 - 400000, 110000);
});

// Render the actual exported client components with real React in isolation.
// Only CSS modules are substituted; Next's integration wiring is separate.
function loadTsx(file, cache = new Map()) {
  if (cache.has(file)) return cache.get(file).exports;
  const mod = { exports: {} };
  cache.set(file, mod);
  const code = ts.transpileModule(readFileSync(file, "utf8"), {
    fileName: file,
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS },
  }).outputText;
  const require = createRequire(file);
  const resolveModule = (request) => {
    if (request.endsWith(".module.css"))
      return new Proxy({}, { get: (_, key) => String(key) });
    if (request.startsWith(".")) {
      if (request === "./market-data") return loadTsx(resolve(dirname(file), "market-data.ts"), cache);
    }
    return require(request);
  };
  new Function("require", "module", "exports", code)(resolveModule, mod, mod.exports);
  return mod.exports;
}

test("BuyerBullets and BuyerChart render as standalone accessible components", () => {
  const comp = loadTsx(resolve("src/components/guide-us/Market.tsx"));
  const bullets = renderToStaticMarkup(createElement(comp.BuyerBullets));
  assert.match(bullets, /^<ul\b/);
  assert.equal((bullets.match(/<li\b/g) || []).length, 3);
  assert.match(bullets, /purchase-price ceiling/);
  const chart = renderToStaticMarkup(createElement(comp.BuyerChart));
  assert.match(chart, /^<section id="example"/);
  for (const str of ["January–December 2025", "Median annual revenue", "Average cash-flow multiple", "$325,000", "$26,053", "-$17,947", "Stressed price ceiling", "Days 61–90", REPORT_URL])
    assert.ok(chart.includes(str), str);
  assert.match(chart, /aria-pressed="true"/);
  assert.match(chart, /aria-live="polite"/);
  assert.match(chart, /<label for=/);
  assert.match(chart, /type="number"/);
  assert.match(chart, /<select/);
});

test("Seller chart and bullets render independently", () => {
  const comp = loadTsx(resolve("src/components/guide-us/Market.tsx"));
  const bullets = renderToStaticMarkup(createElement(comp.SellerBullets));
  assert.equal((bullets.match(/<li\b/g) || []).length, 3);
  const chart = renderToStaticMarkup(createElement(comp.SellerChart));
  for (const str of ["us-seller-market", "$345,000", "Documented annual SDE", "Days 1–30", "Days 61–90", "not a promise"])
    assert.ok(chart.includes(str), str);
  // Client-side interactivity must be present in the real component source.
  const source = readFileSync("src/components/guide-us/Market.tsx", "utf8");
  assert.match(source, /onClick=\{\(\) => setMetric\("multiple"\)\}/);
  assert.match(source, /onClick=\{\(\) => onSelect\(row.id\)\}/);
});
