const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://localhost:3187";
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of (process.env.WIDTHS || "375,390,430,768,1280,1440,1920")
      .split(",")
      .map(Number)) {
      const p = await browser.newPage({ viewport: { width, height: 950 } });
      const errors = [];
      p.on("pageerror", (e) => errors.push(String(e)));
      p.setDefaultTimeout(11000);
      async function go(url) {
        const r = await p.goto(base + url, { waitUntil: "domcontentloaded" });
        assert.equal(r.status(), 200, url);
        await p.waitForLoadState("load");
        await p.locator("header").waitFor();
        await p.waitForTimeout(170);
        assert.doesNotMatch(
          await p.locator("body").innerText(),
          /Example only|Demo only|Demo listings|Local preview|Preview only/i,
          url,
        );
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          width + " overflow " + url,
        );
      }
      await go("/");
      assert.equal(await p.locator(".demo, .services small").count(), 0);
      assert.doesNotMatch(
        await p
          .locator(".card .picture")
          .first()
          .evaluate((el) => getComputedStyle(el, "::after").content),
        /demo/i,
      );
      if (width < 940) {
        await p.getByLabel("Menu", { exact: true }).click();
        await p.locator("nav.open").waitFor();
        await p.getByLabel("Menu", { exact: true }).click();
      }
      await p.getByLabel("Filter by industry").selectOption("Cleaning");
      assert.match(
        await p.locator("article h3").first().innerText(),
        /Cleaning/,
      );
      await p.getByLabel("Filter by industry").selectOption("All");
      await p.locator(".save").first().click();
      await p.locator(".compare").first().click();
      await p.locator(".compare").nth(1).click();
      await go("/compare");
      assert.equal(await p.locator(".comparison img").count(), 2);
      await p.getByText("Show differences only").click();
      await go("/saved");
      assert.equal(await p.locator(".card").count(), 1);
      await go("/");
      await p.locator(".quickSearch").click();
      await p.locator("input[name=q]").fill("Manufacturing");
      await p.locator(".searchbox .primary").click();
      await p.waitForURL(/businesses\?/);
      await p.waitForTimeout(300);
      if (width < 940) await p.locator(".toolbar .mobile").click();
      await p.getByLabel("Min SDE", { exact: true }).fill("250000");
      if (width < 940) await p.locator(".filters .primary").click();
      await p.getByLabel("Sort", { exact: true }).selectOption("Highest SDE");
      const sde = await p
        .locator(".stats div:nth-child(2) b")
        .allTextContents();
      assert.ok(sde.length);
      let last = Infinity;
      for (const x of sde) {
        const n = Number(x.replace(/[^0-9]/g, ""));
        assert.ok(n >= 250000 && n <= last);
        last = n;
      }
      await p.getByText("Save search", { exact: true }).click();
      await p.getByLabel("Map view").click();
      await p.locator(".map button").first().click();
      await go("/dashboard/searches");
      await p.getByText("Opening workspace…").waitFor({ state: "hidden" });
      assert.match(await p.locator("main").innerText(), /250000/);
      await go("/businesses?where=33131&radius=50");
      await p.locator(".card").first().waitFor();
      await go("/businesses/specialty-coffee-shop-miami-fl?contact=1");
      await p.locator("#contact-seller textarea[name=message]:focus").waitFor();
      assert.equal(await p.locator("dialog[open]").count(), 0);
      await go("/sell");
      await p.locator("#estimate select").first().selectOption("Cleaning");
      await p
        .getByLabel("Annual owner earnings ($)", { exact: true })
        .fill("180000");
      await p.locator("#estimate button[type=submit]").click();
      await p.getByText("$414,000", { exact: true }).first().waitFor();
      if (width === 1280 || width === 390)
        for (const route of [
          "categories",
          "locations",
          "businesses",
          "states/florida",
          "cities/miami-fl",
          "categories/cleaning-businesses",
          "featured",
          "new",
          "financing",
          "valuation",
          "create-listing",
          "pricing",
          "services",
          "dashboard",
          "dashboard/listings",
          "dashboard/documents",
          "dashboard/subscription",
          "dashboard/settings",
          "dashboard/inquiries",
          "dashboard/acquisitions",
          "login",
          "register",
          "how-it-works",
          "resources",
          "resources/1",
          "privacy",
          "terms",
          "contact",
          "about",
        ])
          await go("/" + route);
      assert.deepEqual(errors, []);
      console.log(width, "passed", sde.length, "manufacturers");
      await p.close();
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
