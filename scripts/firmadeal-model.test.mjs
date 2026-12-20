import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { commission, median, monthlyPayment, normalizedEbitda, valuation } from "../src/lib/firmadeal-model.ts";
import { safeReturn } from "../src/lib/firmadeal-input.ts";
import { rankSuccessors } from "../src/lib/firmadeal-match.ts";

test("normalizes earnings and separates debt and cash", () => {
  const earnings = normalizedEbitda({ebitda:200000,expense:30000,income:10000,ownerPaid:100000,ownerMarket:80000,rentPaid:20000,rentMarket:30000});
  assert.equal(earnings,230000);
  assert.equal(median([earnings,220000]),225000);
  assert.deepEqual(valuation(225000,3,5,300000,50000,0)?.equity,[425000,875000]);
  assert.equal(valuation(225000,3,5,null,50000,0)?.equity,null);
  assert.equal(valuation(-1,3,5,0,0,0),null);
  assert.deepEqual(valuation(20000,2,4,300000,0,0)?.equity,[-260000,-220000]);
});
test("calculates advisor quotes and funding examples", () => {
  assert.equal(commission(100000,2,3000,500,19),4165);
  assert.equal(monthlyPayment(12000,0,12),1000);
  assert.ok(monthlyPayment(12000,4,12)>1000);
});
test("limits the atlas to 16 genuine state IDs",async () => {
  const rows = JSON.parse(await readFile(new URL("../src/data/firmadeal/atlas.json",import.meta.url),"utf8"));
  assert.equal(new Set(rows.map(row=>row.id)).size,16);
  assert.equal(rows.reduce((sum,row)=>sum+row.transfers,0),186500);
  assert.equal(rows.find(row=>row.id==="03").rate,61);
});
test("login return accepts local paths", () => {
  assert.equal(safeReturn("/sell?region=Bayern"),"/sell?region=Bayern");
  assert.equal(safeReturn("//outside.invalid"),"/dashboard");
  assert.equal(safeReturn("javascript:void(0)"),"/dashboard");
});
test("recommendations distinguish operators from investors", () => {
  const criteria={category:"Handwerk",country:"DE",region:"Bayern",type_of_operation:"unternehmensuebertragung",asking_price:600000};
  const candidate={id:"a",role:"operator",sector:"Handwerk",region:"Bayern",currency:"EUR",budget_min:null,budget_max:null,confirmed_at:"2026-12-20"};
  const scores=rankSuccessors(criteria,[candidate,{...candidate,id:"b",role:"investor"},{...candidate,id:"c",region:"Sachsen"},{...candidate,id:"d",budget_max:500000}]);
  assert.deepEqual(scores.map(({person})=>person.id),["a"]);
  assert.match(scores[0].reasons.at(-1),/offen/);
});
