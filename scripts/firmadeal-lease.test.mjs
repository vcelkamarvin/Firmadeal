import test from "node:test";
import assert from "node:assert/strict";
import { leaseImpact } from "../src/lib/restaurant-lease.ts";

test("lease change compares twelve months and keeps losses signed", () => {
  assert.deepEqual(leaseImpact("3000", "3500", "70000"), {before:36000, after:42000, delta:-6000, earnings:64000});
  assert.equal(leaseImpact("3000", "2500", "-10000").earnings, -4000);
  assert.equal(leaseImpact("0", "0", "0").earnings, 0);
});

test("incomplete or unsupported lease figures do not produce a result", () => {
  for (const invalid of ["", " ", "3.25", "-1", "1e3", "10000000"]) {
    assert.equal(leaseImpact(invalid, "3500", "70000"), null);
    assert.equal(leaseImpact("3000", invalid, "70000"), null);
  }
  assert.equal(leaseImpact("3000", "3500", ""), null);
});
