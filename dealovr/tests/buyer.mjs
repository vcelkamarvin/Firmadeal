import test from "node:test";
import assert from "node:assert/strict";
import { acquire } from "../core/math.ts";
test("a standard 30-year 6% loan for $100k costs $599.55 per month", () => {
  const r = acquire(125000, 40000, 25000, 6, 30);
  assert.equal(r.bank, 100000);
  assert.equal(r.payment, 599.55);
  assert.equal(r.debt, 7194.6);
  assert.equal(r.annual, 32805.4);
});
test("mixed loans split the principal and expenses count exactly once", () => {
  const r = acquire(
    200000,
    90000,
    50000,
    0,
    10,
    60000,
    0,
    5,
    5000,
    3000,
    35000,
    6000,
    100,
    2000,
  );
  assert.equal(r.bank, 90000);
  assert.equal(r.initial, 60000);
  assert.equal(r.payment, 1850);
  assert.equal(r.debt, 22200);
  assert.equal(r.annual, 26800);
  assert.equal(r.dscr, 49000 / 22200);
});
test("cash purchases have no debt service or coverage", () => {
  const r = acquire(210000, 60000, 210000);
  assert.equal(r.payment, 0);
  assert.equal(r.dscr, null);
  assert.equal(r.payback, 3.5);
});
test("zero equity, negative cash flow and no payback", () => {
  const r = acquire(250000, 20000, 0, 10, 5);
  assert.equal(r.roi, null);
  assert.ok(r.annual < 0);
  assert.equal(r.payback, null);
});
test("reject invalid amounts and infeasible capital stacks", () => {
  for (const args of [
    [0, 0],
    [1, 1, 2],
    [5, 2, 4, 0, 2, 2],
    [50, 3, 0, -1],
    [50, 3, 0, 9, 0],
    [10, 3, 1, Infinity],
    [10, NaN],
  ])
    assert.equal(acquire(...args), null);
  assert.equal(acquire(0.3, 1, 0.2, 0, 1, 0.1).bank, 0);
});
