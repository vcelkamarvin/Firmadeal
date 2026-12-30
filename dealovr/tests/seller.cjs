const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [1440, 390]) {
      const p = await browser.newPage({ viewport: { width, height: 1000 } });
      p.setDefaultTimeout(9000);
      const shot = async (n) => {
        if (process.env.SHOTS) {
          await p.waitForTimeout(330);
          await p.screenshot({
            path: process.env.SHOTS + "/" + n + width + ".jpg",
            quality: 90,
          });
        }
      };
      const go = async (url) =>
        p.goto((process.env.BASE || "http://localhost:3187") + url, {
          waitUntil: "networkidle",
        });
      const click = async (text) =>
        p.getByRole("button", { name: text, exact: true }).click();
      await go("/");
      assert.equal(await p.locator("h1").count(), 1);
      assert.equal(await p.locator("#estimate").count(), 1);
      assert.equal(await p.locator(".bankLinks a").count(), 4);
      assert.ok(
        await p
          .locator("#estimate")
          .evaluate(
            (el) =>
              el.getBoundingClientRect().top <
              document.getElementById("browse").getBoundingClientRect().top,
          ),
      );
      await shot("owner-home");
      await p.locator("#estimate select").first().selectOption("HVAC");
      await p.getByText("2.80×", { exact: true }).first().waitFor();
      await p.locator("#estimate select").first().selectOption("Cleaning");
      await p
        .getByLabel("Annual owner earnings ($)", { exact: true })
        .fill("180000");
      await click("Get my free valuation");
      assert.match(await p.locator("#estimate .quote").innerText(), /153 days/);
      assert.match(
        await p.locator("#estimate .quote").innerText(),
        /\$414,000/,
      );
      await shot("owner-result");
      await click("Create my private draft");
      await p.waitForURL(/create-listing/);
      await click("Photos & price");
      assert.equal(
        await p.getByLabel("Asking price ($)").inputValue(),
        "414000",
      );
      await shot("owner-draft");
      const price = p.getByLabel("Asking price ($)");
      await price.fill("420000");
      await go("/");
      await p
        .locator("#owner-calculator")
        .getByRole("link", { name: "Resume my draft" })
        .click();
      await p.waitForURL(/create-listing/);
      assert.equal(await price.inputValue(), "420000");
      await click("Estimate my price");
      await p
        .getByLabel("Annual owner earnings ($)", { exact: true })
        .fill("190000");
      await click("Use this estimate");
      assert.equal(await price.inputValue(), "437000");
      await click("Preview listing");
      await p.locator(".listingCopy summary").click();
      assert.match(await p.locator(".publicDraft").innerText(), /190,000/);
      await shot("owner-preview");

      await shot("owner-plans");
      await click("Choose Annual");
      await click("Save privately");
      await p.getByText("Your private draft is ready").waitFor();
      const events = await p.evaluate(() =>
        JSON.parse(localStorage.getItem("dealovr-events-v1")),
      );
      assert.equal(
        events.filter((x) => x.event === "demo_listing_submitted").length,
        1,
      );
      assert.ok(
        events.some(
          (x) => x.event === "seller_page_viewed" && x.page === "home",
        ),
      );
      assert.doesNotMatch(JSON.stringify(events), /180000|190000|420000/);
      await p.evaluate(() => localStorage.removeItem("dealovr-us-v1"));
      await go("/sell");
      await p.locator("#estimate select").first().selectOption("Cleaning");
      await p
        .getByLabel("Annual owner earnings ($)", { exact: true })
        .fill("180000");
      await p.getByText("Optional details", { exact: true }).first().click();
      await p.locator("#estimate details select").first().selectOption("FL");
      await p.getByText("Optional details", { exact: true }).first().click();
      await click("Get my free valuation");
      await p.getByText("$41,001", { exact: true }).first().waitFor();
      await shot("estimate");
      await click("Create my free listing draft");
      await p.waitForURL(/create-listing/);
      await click("Photos & price");
      await p.getByText("Confidential title", { exact: true }).waitFor();
      assert.equal(
        await p.getByLabel("Asking price ($)").inputValue(),
        "414000",
      );
      await p.getByText("What matters to you in a buyer?").click();
      await p.getByLabel("Employees", { exact: true }).check();
      await shot("draft");
      await click("Preview listing");

      await click("Choose Annual");
      await click("Save privately");
      await go("/dashboard/listings");
      assert.match(await p.locator("main").innerText(), /In review/);
      await shot("sellerAccount");
      await go("/businesses/specialty-coffee-shop-miami-fl");
      await p.locator("#financials").evaluate((e) => e.scrollIntoView());
      await shot("financials");
      await go("/businesses");
      for (let i = 0; i < 3; i++)
        await p.locator("article .compare").nth(i).click();
      await go("/compare");
      await shot("compare");
      console.log(width, "seller and comparison OK");
      await p.close();
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
