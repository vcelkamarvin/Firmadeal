const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch();
  try {
    for (const w of [390, 1440, 320]) {
      const p = await b.newPage({
        viewport: { width: w, height: w < 600 ? 820 : 900 },
      });
      p.setDefaultTimeout(7500);
      const base = process.env.BASE || "http://localhost:3187",
        errors = [];
      p.on("pageerror", (e) => errors.push(String(e)));
      async function snap(k) {
        await p.waitForTimeout(140);
        if (process.env.SHOTS)
          await p.screenshot({
            path: process.env.SHOTS + "/onboard-" + k + w + ".jpg",
            quality: 86,
          });
        assert.ok(
          await p.evaluate(
            () => innerWidth >= document.documentElement.scrollWidth,
          ),
          "overflow " + w + k,
        );
      }
      const click = (name) =>
        p.getByRole("button", { name, exact: true }).click();
      await p.goto(base + "/", { waitUntil: "networkidle" });
      await snap("home");
      await click("I know my asking price");
      await p.locator("#estimate select").first().selectOption("Cleaning");
      await p.getByLabel("Asking price ($)").fill("410000");
      await snap("custom");
      await click("Create my private draft");
      await p.waitForURL(/create-listing/);
      await p.getByLabel("Asking price ($)").waitFor();
      assert.equal(
        await p.getByLabel("Asking price ($)").inputValue(),
        "410000",
      );
      await snap("directBasics");
      await p.getByRole("textbox", { name: "Short summary" }).fill("   ");
      await click("Preview listing");
      assert.ok(
        await p.getByRole("textbox", { name: "Short summary" }).isVisible(),
      );
      await p
        .getByRole("textbox", { name: "Short summary" })
        .fill("A janitorial business serving retailers.");
      await click("Preview listing");
      assert.doesNotMatch(
        await p.locator(".publicDraft").innerText(),
        /earnings|0 in sales/,
      );
      await snap("preview");
      await p.goBack();
      await p.getByRole("textbox", { name: "Short summary" }).waitFor();
      assert.equal(
        await p.getByRole("textbox", { name: "Short summary" }).inputValue(),
        "A janitorial business serving retailers.",
      );
      await click("Save & exit");
      await p.waitForURL(base + "/");
      await p.getByRole("link", { name: "Resume my draft" }).click();
      await p.waitForURL(/create-listing/);
      await click("Back");
      await click("Estimate my price instead");
      await p.getByLabel("Annual owner earnings ($)").fill("180000");
      await click("Get my free valuation");
      await click("Prepare my draft");
      await snap("basics");
      const price = p.getByLabel("Asking price ($)");
      assert.equal(await price.inputValue(), "410000");
      await click("Use estimate of $414,000");
      assert.equal(await price.inputValue(), "414000");
      await click("Preview listing");
      assert.match(await p.locator(".publicDraft").innerText(), /180,000/);
      await snap("priced");
      await click("Choose a plan");
      await snap("plan");
      await p.goBack();
      await p.locator(".publicDraft").waitFor();
      assert.deepEqual(errors, []);
      await p.close();
      console.log("Passed", w);
    }
  } finally {
    await b.close();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
