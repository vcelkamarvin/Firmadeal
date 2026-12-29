const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:3917";
assert.ok(["localhost", "127.0.0.1"].includes(new URL(base).hostname));
const seller = ["seller-guide/free", "seller-guide"];
const buyer = ["buyer-guide/free", "buyer-guide/start"];
(async () => {
  const b = await chromium.launch();
  try {
    for (const width of [1440, 390, 320, 1181]) {
      const p = await b.newPage({
        viewport: { width, height: width < 600 ? 844 : 960 },
      });
      p.setDefaultTimeout(7500);
      const failures = [];
      p.on("pageerror", (e) => failures.push(e.message));
      await p.route("**/*", (route) =>
        new URL(route.request().url()).origin === base
          ? route.continue()
          : route.abort(),
      );
      const visit = async (path) => {
        const response = await p.goto(base + path, {
          waitUntil: "domcontentloaded",
        });
        assert.equal(response.status(), 200, path);
        await p.locator("header").waitFor();
      };
      const check = async (paths) => {
        await p.locator(".bookOptions").first().waitFor();
        assert.deepEqual(
          await p
            .locator(".bookOptions a")
            .evaluateAll((els) => els.map((e) => e.href)),
          paths.map((t) => "https://www.firmadeal.de/us/" + t),
        );
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          "overflow " + width + " " + p.url(),
        );
      };
      await visit("/");
      await p.locator("#owner-calculator").waitFor();
      await p.locator("#browse").waitFor();
      assert.equal(await p.locator(".guideShelf, .bookOptions").count(), 0);
      assert.equal(
        await p.locator('a[href^="https://www.firmadeal.de/us/"]').count(),
        0,
      );
      assert.equal(await p.locator("header a[href='/resources']").count(), 0);
      assert.equal(await p.locator("footer a[href='/resources']").count(), 1);
      assert.equal(
        await p.locator("footer a[href='/resources']").innerText(),
        "Resources",
      );
      assert.ok(
        await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        "home overflow " + width,
      );
      if (process.env.SHOTS)
        await p.screenshot({
          path: process.env.SHOTS + "/home-" + width + ".png",
        });
      if (width <= 1180)
        await p.getByRole("button", { name: "Menu", exact: true }).click();
      assert.equal(
        await p.getByRole("link", { name: "E-books", exact: true }).count(),
        0,
      );
      if (width <= 1180)
        await p.getByRole("button", { name: "Menu", exact: true }).click();
      await p.locator("footer a[href='/resources']").click();
      await p.waitForURL(/resources/);
      await p.locator(".bookDetails li").first().waitFor();
      await check([...seller, ...buyer]);
      if (process.env.SHOTS)
        await p.screenshot({
          path: process.env.SHOTS + "/guides-" + width + ".png",
        });
      await visit("/businesses");
      await check(buyer);
      await visit(
        "/sell?utm_source=instagram&utm_medium=organic_story&utm_campaign=us_seller_pilot&utm_content=us03a",
      );
      await check(seller);
      const allowed = p.getByRole("checkbox", { name: /remember the video/ });
      await allowed.waitFor();
      assert.equal(await allowed.isChecked(), false);
      const optIn = width !== 320;
      if (optIn) await allowed.check();
      await p.locator("#estimate select").first().selectOption("Cleaning");
      await p
        .getByLabel("Annual owner earnings ($)", { exact: true })
        .fill("180000");
      const click = (name) =>
        p.getByRole("button", { name, exact: true }).click();
      await click("Get my free valuation");
      await click("Create my free listing draft");
      await p.waitForURL(/create-listing/);
      await p.getByRole("textbox", { name: "Short summary" }).waitFor();
      await click("Save & exit");
      await p.waitForURL(base + "/");
      await p.getByRole("link", { name: "Resume my draft" }).click();
      await p.waitForURL(/create-listing/);
      await p.getByRole("textbox", { name: "Short summary" }).waitFor();
      const draft = await p.evaluate(
        () => JSON.parse(localStorage.getItem("dealovr-us-v1")).draft,
      );
      assert.equal(Boolean(draft.pilot_first_seen), optIn);
      let checkout;
      await p.route("**/api/billing/**", async (route) => {
        if (route.request().url().endsWith("/checkout")) {
          checkout = route.request().postDataJSON();
          return route.fulfill({
            status: 503,
            json: { error: "Mock stopped before Stripe" },
          });
        }
        return route.fulfill({
          json: { mode: "test", status: "none", active: false, portal: false },
        });
      });
      await click("Preview listing");
      await click("Choose a plan");
      await click("Choose Annual");
      await click("Continue to Stripe");
      await p.getByText("Mock stopped before Stripe").waitFor();
      assert.equal(checkout.pilot?.utm_content, optIn ? "us03a" : undefined);
      assert.deepEqual(failures, []);
      console.log(
        width,
        "home without book promotion, direct links, layout, draft recovery and mocked checkout passed",
      );
      await p.close();
    }
  } finally {
    await b.close();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
