const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:3238";
const origin = "https://dealovr.vercel.app";
(async () => {
  const browser = await chromium.launch();
  try {
    const err = [];
    for (const width of [1366, 390]) {
      const p = await browser.newPage({
        viewport: { width, height: width > 500 ? 880 : 844 },
      });
      p.on("pageerror", (e) => err.push(e.message));
      const go = async (path) => {
        const response = await p.goto(base + path, {
          waitUntil: "networkidle",
        });
        assert.equal(response.status(), 200, path);
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          "overflow " + path + " " + width,
        );
      };
      async function shot(key) {
        if (process.env.SHOTS)
          await p.screenshot({
            path: process.env.SHOTS + "/" + key + width + ".png",
          });
      }
      await go("/industries");
      await shot("hub");
      assert.equal(await p.locator(".igTable a").count(), 24);
      await p.getByLabel("Sort industries").selectOption("multiple");
      assert.equal(
        await p.locator(".igTable a").first().getAttribute("href"),
        "/industries/car-washes",
      );
      await p.getByLabel("Search industries").fill("hvac");
      assert.equal(await p.locator(".igTable a").count(), 1);
      await p.getByLabel("Search industries").fill("pool");
      await p.locator(".poolLink").click();
      await p.waitForURL("**/industries/pool-maintenance");
      await p.locator(".poolCalc .primary").waitFor();
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "pool overflow",
      );
      await shot("pool");
      assert.equal(
        await p.locator(".poolCalc strong").textContent(),
        "$12,800",
      );
      await p.getByLabel("Active pools").fill("100");
      assert.equal(
        await p.locator(".poolCalc strong").textContent(),
        "$16,000",
      );
      await p.getByLabel("Your asking price").fill("$395,000");
      await p.locator(".poolCalc .primary").click();
      await p.waitForURL("**/create-listing");
      const poolDraft = await p.evaluate(() => {
        const draft = JSON.parse(localStorage.getItem("dealovr-us-v1")).draft;
        return draft;
      });
      assert.deepEqual(
        [poolDraft.industry, poolDraft.price, poolDraft.sde],
        ["Pool maintenance", "395000", ""],
      );
      await p.evaluate(() => localStorage.removeItem("dealovr-us-v1"));
      await go("/industries/e-commerce");
      await p.locator("#guide-sde").fill("100000");
      assert.equal(await p.locator(".igCalc strong").textContent(), "$333,000");
      await shot("ecommerce");
      await go("/industries/electrical-and-mechanical-contracting");
      await shot("electric");
      await go("/industries/cleaning");
      await shot("cleaning");
      await p.locator("#guide-sde").fill("$180,000");
      assert.equal(await p.locator(".igCalc strong").textContent(), "$414,000");
      await p.getByRole("button", { name: "Create my private draft" }).click();
      await p.waitForURL("**/create-listing");
      const draft = await p.evaluate(
        () => JSON.parse(localStorage.getItem("dealovr-us-v1")).draft,
      );
      assert.deepEqual(
        [draft.industry, draft.price, draft.sde],
        ["Cleaning", "414000", "180000"],
      );
      await go("/industries/hvac");
      await p.locator("#guide-sde").fill("205000");
      p.once("dialog", (d) => d.dismiss());
      await p.getByRole("button", { name: "Create my private draft" }).click();
      assert.equal(
        await p.evaluate(
          () =>
            JSON.parse(localStorage.getItem("dealovr-us-v1")).draft.industry,
        ),
        "Cleaning",
      );
      await go("/");
      assert.equal(await p.locator(".guideShelf a").count(), 5);
      console.log(
        "Guide layout, sort, search, draft and overwrite protection passed",
        width,
      );
      await p.close();
    }
    assert.deepEqual(err, []);
    const p = await browser.newPage({ javaScriptEnabled: false });
    const get = async (path) => {
      const r = await p.request.get(base + path);
      assert.equal(r.status(), 200, path);
      return r.text();
    };
    assert.match(
      await get("/robots.txt"),
      /Allow: \/\s+Sitemap: https:\/\/dealovr\.vercel\.app\/sitemap.xml/,
    );
    const links = [
      ...(await get("/sitemap.xml")).matchAll(/<loc>(.*?)<\/loc>/g),
    ].map((m) => m[1]);
    assert.equal(links.length, 243);
    const titles = new Set(),
      descriptions = new Set();
    for (const url of links) {
      assert(url.startsWith(origin + "/"));
      const path = url.slice(origin.length);
      const res = await p.goto(base + path, { waitUntil: "domcontentloaded" });
      assert.equal(res.status(), 200, path);
      assert.doesNotMatch(
        res.headers()["x-robots-tag"] || "",
        /noindex/i,
        path,
      );
      assert.equal(
        await p.locator("meta[name=robots]").getAttribute("content"),
        "index, follow",
        path,
      );
      assert.equal(
        await p.locator("link[rel=canonical]").getAttribute("href"),
        url,
        path,
      );
      assert.equal(await p.locator("h1").count(), 1, path);
      if (path === "/")
        assert.equal(
          await p.locator('head meta[name="google-site-verification"]').count(),
          1,
        );
      titles.add(await p.title());
      descriptions.add(
        await p.locator("meta[name=description]").getAttribute("content"),
      );
      if (path.startsWith("/industries/")) {
        const schema = JSON.parse(
          await p
            .locator('script[type="application/ld+json"]')
            .first()
            .textContent(),
        );
        assert.equal(schema.breadcrumb.itemListElement[2].item, url);
        assert.equal(await p.locator(".igChecklist li").count(), 3);
        for (const a of await p.locator(".igRelated a").all())
          assert(links.includes(origin + (await a.getAttribute("href"))));
      }
    }
    assert.equal(titles.size, links.length);
    assert.equal(descriptions.size, links.length);
    for (const path of [
      "/dashboard/messages",
      "/preview",
      "/businesses?cat=Cleaning",
      "/businesses/pool-maintenance-company-phoenix-az",
      "/create-listing",
      "/categories",
      "/login",
    ]) {
      await p.goto(base + path, { waitUntil: "domcontentloaded" });
      assert.match(
        await p.locator("meta[name=robots]").first().getAttribute("content"),
        /noindex/,
        path,
      );
    }
    assert.equal(
      (await p.request.get(base + "/industries/does-not-exist")).status(),
      404,
    );
    console.log(
      "All 243 sitemap URLs, HTML without JS, titles, canonical, descriptions, structured data and 7 exclusions passed",
    );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
