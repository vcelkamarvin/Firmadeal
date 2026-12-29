import { test } from "node:test";
import assert from "node:assert/strict";
import { publicPaths, pageMeta, origin } from "../core/seo.ts";
import { sectors, industryPath, bySlug, guideFor } from "../core/industries.ts";
import { guides } from "../core/industry-guides.ts";
import { rates } from "../core/market.ts";

test("Only approved public US production pages can opt in to indexing", () => {
  const id = process.env.VERCEL_PROJECT_ID,
    env = process.env.VERCEL_ENV;
  try {
    process.env.VERCEL_PROJECT_ID = "prj_GGtdyF7pYWFcohCyg0l5uIvq2GVM";
    process.env.VERCEL_ENV = "preview";
    const index = (path) => pageMeta(path, "Title", "Description").robots.index;
    assert.equal(index("/"), false);
    process.env.VERCEL_ENV = "production";
    assert.equal(publicPaths.length, 243);
    assert.equal(new Set(publicPaths).size, publicPaths.length);
    for (const path of publicPaths) {
      assert.equal(index(path), true);
      assert.equal(
        pageMeta(path, "Title", "Description").alternates.canonical,
        origin + path,
      );
    }
    for (const path of [
      "/admin",
      "/preview",
      "/login",
      "/dashboard",
      "/businesses",
      "/businesses/pool-maintenance-company-phoenix-az",
      "/listing/123",
      "/create-listing",
      "/industries/unknown",
      "/industries/cleaning?q=1",
    ])
      assert.equal(index(path), false);
    process.env.VERCEL_PROJECT_ID = "elsewhere";
    assert.equal(index("/industries"), false);
  } finally {
    if (id === undefined) delete process.env.VERCEL_PROJECT_ID;
    else process.env.VERCEL_PROJECT_ID = id;
    if (env === undefined) delete process.env.VERCEL_ENV;
    else process.env.VERCEL_ENV = env;
  }
});
test("Guide examples, source, paths and cross-links cover every benchmark exactly once", () => {
  assert.deepEqual(Object.keys(guides).sort(), [...sectors].sort());
  assert.equal(
    new Set(Object.values(guides).map((g) => g.question)).size,
    sectors.length,
  );
  for (const sector of sectors) {
    const g = guides[sector];
    assert.equal(bySlug(industryPath(sector).split("/")[2]), sector);
    assert.equal(g.checks.length, 3);
    assert(
      rates[sector].sales > 0 &&
        rates[sector].days > 0 &&
        rates[sector].multiple > 0,
    );
    assert.match(rates[sector].source, /^https:/);
    assert.equal(new Set([sector, ...g.related]).size, 3);
    for (const name of g.related) assert(sectors.includes(name));
  }
  assert.equal(guideFor("Laundry"), "Laundromats");
  assert.equal(guideFor("Pool maintenance"), undefined);
});

import { poolRoute } from "../core/pool-route.ts";
test("Route economics include losses and keep estimates distinct from asking prices", () => {
  assert.deepEqual(poolRoute(80, 160, 95, 12), {
    monthly: 12800,
    annual: 153600,
    contribution: 5200,
    weeklyDriveHours: 16,
  });
  assert.equal(poolRoute(80, 160, 170, 9).contribution, -800);
  assert.equal(poolRoute(80, 160, 95, 9).weeklyDriveHours, 12);
  assert.equal(poolRoute(-1, 160, 95, 10), null);
  assert.equal(poolRoute(1, Infinity, 95, 10), null);
  assert.equal(rates["Pool maintenance"], undefined);
});

import {
  byState,
  cityPath,
  cities,
  totals,
  sectorsByNaics,
  localPages,
} from "../core/local-markets.ts";
import { inventory, cityUrl } from "../core/data.ts";
test("US guides cover all states, existing city links and published Census observations", () => {
  assert.equal(byState.length, 50);
  assert.equal(cities.length, 160);
  assert.equal(localPages.size, 1 + byState.length + cities.length);
  for (const b of inventory) assert(localPages.has(cityUrl(b)));
  for (const state of byState) {
    assert(state.cities.length >= 3);
    assert(localPages.has(state.path));
    for (const c of state.cities) {
      assert(localPages.has(cityPath(c)));
      assert(c.zips.length > 0 && c.zips.length <= 5);
      assert(c.zips.every((z) => /^\d{5}$/.test(z.zip)));
      assert(c.comparable > 0 && c.comparable <= c.est);
    }
    for (const row of [totals[state.code], ...state.cities]) {
      assert(row.est > 0 && row.jobs > 0 && row.previous > 0);
      assert(Object.keys(row.mix).length >= 5);
      for (const [code, n] of Object.entries(row.mix)) {
        assert(sectors.includes(sectorsByNaics[code][1]));
        assert(n > 0 && n <= row.est);
      }
    }
  }
});
