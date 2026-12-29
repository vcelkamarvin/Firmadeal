const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:3238";
const origin = "https://dealovr.vercel.app";
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [390, 1440]) {
      const p = await browser.newPage({ viewport: { width, height: 844 } });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      for (const path of [
        "/states/florida",
        "/cities/new-york-ny",
        "/cities/virginia-beach-va",
        "/locations",
      ]) {
        const response = await p.goto(base + path, {
          waitUntil: "networkidle",
        });
        assert.equal(response.status(), 200, path);
        if (process.env.SHOTS)
          await p.screenshot({
            path:
              process.env.SHOTS + "/" + path.split("/").pop() + width + ".png",
          });
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          "overflow " + path + " " + width,
        );
        const schema = JSON.parse(
          await p
            .locator('script[type="application/ld+json"]')
            .first()
            .textContent(),
        );
        assert.equal(
          schema.breadcrumb.itemListElement.at(-1).item,
          origin + path,
        );
        assert.doesNotMatch(
          await p.locator("body").innerText(),
          /NaN|undefined|Infinity/,
        );
      }
      assert.equal(await p.locator(".lmGrid a").count(), 210);
      await p.getByLabel("Find a state or city").fill("miami");
      assert.equal(await p.locator(".lmGrid section").count(), 1);
      await p.locator('.lmGrid a[href="/cities/miami-fl"]').click();
      await p.waitForURL("**/cities/miami-fl");
      await p.locator(".lmTool select").selectOption({ label: "Cleaning" });
      await p.locator("#guide-sde").fill("180000");
      await p.locator(".lmTool .primary").click();
      await p.waitForURL("**/create-listing");
      const draft = await p.evaluate(
        () => JSON.parse(localStorage.getItem("dealovr-us-v1")).draft,
      );
      assert.deepEqual(
        [draft.industry, draft.state, draft.price],
        ["Cleaning", "FL", "414000"],
      );
      await p.goto(base + "/states/florida?cat=Cleaning");
      assert.match(
        await p.locator("meta[name=robots]").first().getAttribute("content"),
        /noindex/,
      );
      assert.equal(
        await p.locator("link[rel=canonical]").getAttribute("href"),
        origin + "/states/florida",
      );
      assert.deepEqual(errors, []);
      for (const path of ["/states/unknown", "/cities/invalid-xx"])
        assert.equal((await p.request.get(base + path)).status(), 404);
      console.log(
        "Directory search, regional drafts, navigation, schema and filters passed at",
        width,
      );
      await p.close();
    }
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
