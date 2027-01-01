import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  sectors, valueRange, annualDebtService, buyerModel, financeAssumptions,
  DUB_SOURCE, KFW_STUDY,
} from "../src/components/guide-de/model.ts";

const source = path => readFileSync(path, "utf8");
const approx = (actual, expected, tolerance = 0.01) =>
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} ≠ ${expected}`);

test("DUB Q4 2026 Micro-Cap snapshot: selected EBITDA multiples, not EBIT", () => {
  assert.deepEqual(sectors.map(s => [s.id, s.low, s.high]), [
    ["automotive", 2.7, 4.2],
    ["machinery", 3.5, 4.8],
    ["construction", 3.6, 4.9],
    ["services", 3.6, 5.2],
    ["facility", 4.1, 5.2],
    ["it", 5.1, 6.6],
  ]);
  assert.equal(DUB_SOURCE, "https://www.dub.de/de/kmu-multiples/");
  assert.match(KFW_STUDY, /kfw\.de\/.*News-Details_876800\.html$/);
  for (const s of sectors) {
    assert.ok(s.low > 0 && s.high > s.low && s.high <= 7);
    const first = valueRange(100000, s);
    const second = valueRange(200000, s);
    assert.deepEqual(second, { low: first.low * 2, high: first.high * 2 });
  }
  assert.deepEqual(valueRange(100000, sectors[3]), { low: 360000, high: 520000 });
  assert.deepEqual(valueRange(100000, sectors[4]), { low: 410000, high: 520000 });
  assert.throws(() => valueRange(-1, sectors[1]), RangeError);
  assert.throws(() => valueRange(NaN, sectors[1]), RangeError);
});

test("monthly amortisation, no interest and zero loan boundaries", () => {
  approx(annualDebtService(350000, 6, 10), 46628.61081549);
  approx(annualDebtService(350000, 0, 10), 35000);
  assert.equal(annualDebtService(0, 6, 10), 0);
  for (const bad of [[-1, 6, 10], [1, -6, 10], [1, 6, 0], [1, NaN, 10]]) {
    assert.throws(() => annualDebtService(...bad), RangeError);
  }
  // Independent month-by-month roll-forward confirms principal retires in 120 months.
  let balance = 350000;
  const payment = annualDebtService(balance, 6, 10) / 12;
  for (let month = 0; month < 120; month++) balance = balance * 1.005 - payment;
  approx(balance, 0);
});

test("German buyer loan, cash after debt, stress and affordable price", () => {
  const m = buyerModel(400000, 100000, 85000);
  assert.equal(m.loan, 350000);
  approx(m.service, 46628.61081549);
  approx(m.remaining, 38371.38918451);
  approx(m.stressRemaining, 21371.38918451);
  approx(m.maxPrice, 575428.47774181);
  approx(buyerModel(m.maxPrice, 100000, 85000).remaining, financeAssumptions.annualBuffer);
  assert.ok(buyerModel(500000, 100000, 30000).remaining < 0);
  assert.equal(buyerModel(100000, 100000, 10000).maxPrice, null);
  assert.equal(buyerModel(100000, 150000, 50000).loan, 0);
  assert.throws(() => buyerModel(100000, 151000, 50000), RangeError);
});

test("four DE routes retain metadata, original forms and test checkout, US slots separate", () => {
  for (const [path, component, free] of [
    ["ebook/page.tsx", "Book", false], ["ebook/kostenlos/page.tsx", "Book", true],
    ["kaufguide/page.tsx", "Buyer", false], ["kaufguide/kostenlos/page.tsx", "Buyer", true],
  ]) {
    const route = source("src/app/" + path);
    assert.match(route, new RegExp(`bookMeta\\(false, ${free}, ${component === "Buyer"}\\)`));
    assert.match(route, new RegExp(`<${component} `));
  }
  const seller = source("src/app/ebook/Book.tsx");
  const buyer = source("src/app/kaufguide/Buyer.tsx");
  assert.match(seller, /free \? <LeadForm \/> : <Paywall \/>/);
  assert.match(seller, /free \? "0 €" : "38 €"/);
  assert.match(seller, /<SellerChart \/>/);
  assert.match(seller, /<SellerPlan \/>/);
  assert.match(buyer, /free \? <Request us=\{us\} \/> : <Paywall us=\{us\} buyer \/>/);
  assert.match(buyer, /"\$19\.99" : "38 €"/);
  assert.match(buyer, /:\s*(?:\(\s*)?<BuyerBullets\s*\/>/);
  assert.match(buyer, /:\s*(?:\(\s*)?<BuyerChart\s*\/>/);
  const market = source("src/components/guide-de/Market.tsx");
  assert.match(market, /type="range"/);
  assert.match(market, /aria-valuetext/);
  assert.match(market, /<select id=\{id\}/);
  assert.match(market, /Q4 2026/);
  assert.match(market, /Preisvorstellungen, keine realisierten Transaktionspreise/);
  assert.doesNotMatch(market, /\$\d|USD|US-Dollar/);
});
