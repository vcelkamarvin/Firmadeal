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
      await p.getByText("Confidential title", { exact: true }).waitFor();
      assert.equal(
        await p.getByLabel("Asking price ($)").inputValue(),
        "414000",
      );
      await p.getByText("What matters to you in a buyer?").click();
      await p.getByLabel("Employees", { exact: true }).check();
      await shot("draft");
      await click("Review photos and listing");
      await click("Choose a plan");
      await click("Choose Annual");
      await click("Complete demo checkout and submit");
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
