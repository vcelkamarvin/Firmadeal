const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch();
  try {
    for (const w of [390, 1440, 320]) {
      const p = await b.newPage({
        viewport: { width: w, height: w < 600 ? 820 : 900 },
      });
      p.setDefaultTimeout(18000);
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
      await p
        .getByRole("combobox", { name: "State", exact: true })
        .selectOption("TX");
      const panel = p.getByRole("complementary", {
        name: "Reach, leads and sale timing",
      });
      const reach = panel.getByRole("slider", {
        name: "Monthly reach target",
      });
      const industry = panel.getByLabel("Industry benchmark");
      const checkPanel = async (target = "30000") => {
        await panel.waitFor({ state: "visible" });
        assert.ok(await reach.isVisible());
        assert.equal(await reach.locator("xpath=ancestor::details").count(), 0);
        assert.match(
          await panel.innerText(),
          target === "10000" ? /Expected lead\b/i : /Expected leads\b/i,
        );

        assert.doesNotMatch(await panel.innerText(), /Example only/i);
        assert.match(
          await panel.innerText(),
          /assumes 1 inquiry per 10,000 viewers/i,
        );
        assert.equal(await reach.inputValue(), target);
        if (!(await industry.isVisible())) {
          await p.locator(".sellerBenchmarks summary").click();
        }
        assert.equal(await industry.inputValue(), "Cleaning");
        assert.match(await panel.innerText(), /153 days/);
      };
      await checkPanel();
      await p.locator(".sellerBenchmarks summary").click();
      assert.ok(await reach.isVisible());
      await snap("directBasics");
      await p.getByRole("textbox", { name: "Short summary" }).fill("   ");
      await click("Photos & price");
      assert.ok(
        await p.getByRole("textbox", { name: "Short summary" }).isVisible(),
      );
      await p
        .getByRole("textbox", { name: "Short summary" })
        .fill("A janitorial business serving retailers.");
      await click("Photos & price");
      assert.equal(
        await p.getByLabel("Asking price ($)").inputValue(),
        "410000",
      );
      assert.ok(await reach.isVisible());
      await click("Preview listing");
      await p.locator(".listingCopy summary").click();
      assert.doesNotMatch(
        await p.locator(".publicDraft").innerText(),
        /earnings|0 in sales/,
      );
      await checkPanel();
      await snap("preview");
      await p.goBack();
      await p.getByLabel("Asking price ($)").waitFor();
      await p.goBack();
      await p.getByRole("textbox", { name: "Short summary" }).waitFor();
      assert.equal(
        await p.getByRole("textbox", { name: "Short summary" }).inputValue(),
        "A janitorial business serving retailers.",
      );
      await click("Photos & price");
      await click("Save & exit");
      await p.waitForURL(base + "/");
      await p
        .locator("#listing-cost")
        .getByRole("link", { name: "Resume my draft" })
        .click();
      await p.waitForURL(/create-listing/);
      await checkPanel();
      await click("Estimate my price");
      await p.getByLabel("Annual owner earnings ($)").fill("180000");
      await click("Use this estimate");
      await snap("basics");
      assert.equal(
        await p.getByLabel("Asking price ($)").inputValue(),
        "414000",
      );
      if (w === 390) {
        const input = p.locator('input[type="file"]');
        await input.setInputFiles({
          name: "broken.jpg",
          mimeType: "image/jpeg",
          buffer: Buffer.from("broken"),
        });
        await p.getByText(/Couldn’t open this photo/).waitFor();
        assert.equal(await p.locator(".photoControls img").count(), 0);
        await input.setInputFiles("public/photos/3-0.webp");
        await p
          .locator(".photoControls img")
          .first()
          .waitFor({ state: "attached" });
        assert.equal(await p.getByText(/Couldn’t open this photo/).count(), 0);
      }
      await click("Preview listing");
      await p.locator(".listingCopy summary").click();
      assert.match(await p.locator(".publicDraft").innerText(), /180,000/);
      await snap("priced");
      await p.getByRole("button", { name: "Choose Annual" }).waitFor();
      await checkPanel();
      assert.equal(
        await panel.locator(".reachNumbers strong").last().innerText(),
        "3",
      );
      await industry.selectOption("Plumbing");
      assert.match(await panel.innerText(), /209 days/);
      assert.match(await panel.innerText(), /61 sales/);
      await snap("plan");
      await reach.press("Home");
      assert.equal(
        await panel.locator(".reachNumbers strong").last().innerText(),
        "0",
      );
      await reach.press("ArrowRight");
      assert.equal(
        await panel.locator(".reachNumbers strong").last().innerText(),
        "1",
      );
      assert.match(await panel.innerText(), /Expected lead\b/i);
      await p.locator(".publicDraft").waitFor();
      assert.equal(await reach.inputValue(), "10000");
      assert.equal(await industry.inputValue(), "Plumbing");
      assert.match(await p.locator(".publicDraft").innerText(), /Cleaning/i);
      await p.goto(base + "/pricing", { waitUntil: "networkidle" });
      await checkPanel("10000");
      await reach.press("Home");
      await p.reload({ waitUntil: "networkidle" });
      await checkPanel("0");
      await industry.selectOption("Restaurants");
      await snap("pricingBenchmark");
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
