const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const origin = process.env.BASE || "http://localhost:3187";
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [1440, 390]) {
      const page = await browser.newPage({ viewport: { width, height: 920 } });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.setDefaultTimeout(15000);
      const enter = async () => {
        await page.goto(origin + "/", { waitUntil: "domcontentloaded" });
        await page.locator("#estimate .primary:enabled").waitFor();
        assert(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
      };
      const click = (name) =>
        page.getByRole("button", { name, exact: true }).click();
      await enter();
      await page.locator('.mhIntro a[href="#listing-cost"]').click();
      const estimate = page.locator(".expectations");
      const numbers = estimate.locator(".reachNumbers strong");
      let leads = 3;
      for (const section of [".mhListingCost", "#plans"]) {
        const price = page.locator(section + " .planPrice").first();
        await price.waitFor();
        assert.match(await price.innerText(), /\$79/);
        assert.deepEqual(await numbers.allTextContents(), [
          (leads * 10000).toLocaleString("en-US"),
          String(leads),
        ]);
        assert.ok(await numbers.last().isVisible());
        await estimate.getByRole("slider").press("ArrowRight");
        leads++;
        await estimate.getByText(String(leads), { exact: true }).waitFor();
        assert.deepEqual(await numbers.allTextContents(), [
          (leads * 10000).toLocaleString("en-US"),
          String(leads),
        ]);
        if (section === ".mhListingCost") {
          await page.locator('.mhPlanLinks a[href="/pricing"]').click();
          await page.waitForURL("**/pricing");
          await page.locator("#plans .tier button:enabled").first().waitFor();
        } else {
          assert.ok(
            (await numbers.first().boundingBox()).y <
              (await price.boundingBox()).y,
          );
        }
      }
      await enter();
      assert.deepEqual(await numbers.allTextContents(), ["50,000", "5"]);
      await click("Next lender");
      assert.equal(
        await page.locator(".bankLinks img").first().getAttribute("alt"),
        "Live Oak Bank",
      );
      await page.getByLabel("Filter by industry").selectOption("Cleaning");
      assert.match(
        await page.locator(".mhOffers .card h3").first().innerText(),
        /Cleaning/,
      );
      await page
        .getByLabel("Business or industry", { exact: true })
        .fill("Coffee");
      await page.locator("select[name=where]").selectOption("Florida");
      await click("Search");
      await page.waitForURL(/businesses\?/);
      assert.equal(new URL(page.url()).searchParams.get("where"), "Florida");
      assert.match(
        await page.locator(".card h3").first().innerText(),
        /Coffee/,
      );
      await enter();
      await page.locator("#estimate select").selectOption("HVAC");
      await page
        .getByLabel("Annual owner earnings ($)", { exact: true })
        .fill("200000");
      assert.equal(
        await page.locator(".mhValue output").innerText(),
        "$560,000",
      );
      await page.getByLabel("Adjust earnings multiple").press("ArrowRight");
      assert.equal(
        await page.locator(".mhValue output").innerText(),
        "$562,000",
      );
      await click("Get my free valuation");
      await click("Create my private draft");
      await page.waitForURL("**/create-listing");
      await page.locator(".listingBasics").waitFor();
      assert.deepEqual(await numbers.allTextContents(), ["50,000", "5"]);
      await click("Photos & price");
      assert.equal(
        await page.getByLabel("Asking price ($)", { exact: true }).inputValue(),
        "562000",
      );
      await enter();
      await click("I know my asking price");
      await page.locator("#estimate select").selectOption("Other");
      await page.getByLabel("Asking price ($)").fill("875000");
      page.once("dialog", (dialog) => dialog.dismiss());
      await click("Create my private draft");
      const draft = async () =>
        page.evaluate(
          () => JSON.parse(localStorage.getItem("dealovr-us-v1")).draft,
        );
      assert.equal((await draft()).price, "562000");
      page.once("dialog", (dialog) => dialog.accept());
      await click("Create my private draft");
      await page.waitForURL("**/create-listing");
      const manual = await draft();
      assert.deepEqual(
        [manual.industry, manual.price, manual.sde],
        ["Other", "875000", ""],
      );
      assert.deepEqual(errors, []);
      console.log(
        width,
        "search, filters, lenders, estimate, custom multiple, manual price, overwrite protection passed",
      );
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
