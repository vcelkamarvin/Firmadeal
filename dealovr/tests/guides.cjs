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
        await p.goto(base + path, { waitUntil: "domcontentloaded" });
        await p.locator(".bookOptions").first().waitFor();
      };
      const check = async (paths) => {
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
      await check([...seller, ...buyer]);
      if (process.env.SHOTS)
        await p.screenshot({
          path: process.env.SHOTS + "/home-" + width + ".png",
        });
      if (width <= 1180)
        await p.getByRole("button", { name: "Menu", exact: true }).click();
      await p.getByRole("link", { name: "E-books", exact: true }).click();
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
      console.log(width, "all links, layout and consent passed");
      await p.close();
    }
  } finally {
    await b.close();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
