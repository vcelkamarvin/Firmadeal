const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://localhost:3187";
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
    });
    page.setDefaultTimeout(18000);
    let mode = "disabled",
      status = "none",
      payload;
    await page.route("**/api/billing/**", (route) => {
      const action = new URL(route.request().url()).pathname.split("/").pop();
      if (action === "checkout") {
        payload = route.request().postDataJSON();
        return route.fulfill({
          json: { url: "https://checkout.stripe.com/example" },
        });
      }
      return route.fulfill({
        json: {
          mode,
          status,
          active: status === "active",
          portal: status === "active",
          plan: status === "none" ? undefined : "Annual",
        },
      });
    });
    await page.route("https://checkout.stripe.com/**", (route) =>
      route.fulfill({ contentType: "text/html", body: "<p>Mock checkout</p>" }),
    );
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    await page.goto(base, { waitUntil: "networkidle" });
    const slider = page.getByRole("slider", { name: "Monthly reach target" });
    const checkReach = async () => {
      assert.equal(await slider.inputValue(), "40000");
      assert.deepEqual(
        await page.locator(".reachNumbers strong").allTextContents(),
        ["40,000", "4"],
      );
    };
    await slider.press("ArrowRight");
    await page.locator('.mhPlanLinks a[href="/pricing"]').click();
    await page.locator("#plans .tier button:enabled").first().waitFor();
    await checkReach();
    await page.locator("#plans .tier").first().getByRole("button").click();
    await page
      .locator(".industryStart button")
      .filter({ hasText: "Cleaning" })
      .click();
    await checkReach();
    await page.getByLabel("Short summary").fill("Commercial cleaning business");
    await click("Photos & price");
    await checkReach();
    await page.getByLabel("Asking price ($)", { exact: true }).fill("414000");
    await click("Preview listing");
    await checkReach();
    await click("Choose Annual");
    await click("Save privately");
    await page.getByText("Your private draft is ready").waitFor();
    await page.goto(base + "/dashboard/listings", { waitUntil: "networkidle" });
    await page.getByText("Only on this device", { exact: true }).waitFor();
    assert.equal(
      await page.getByRole("button", { name: "Choose a plan" }).count(),
      0,
    );
    mode = "live";
    await page.evaluate(() =>
      document.dispatchEvent(new Event("visibilitychange")),
    );
    await click("Choose a plan");
    await page.waitForURL(/create-listing/);
    assert.equal(
      await page
        .getByRole("button", { name: "Choose Annual" })
        .getAttribute("aria-pressed"),
      "true",
    );
    assert.equal(await page.getByText("Save privately").count(), 0);

    await page.getByText(/399 USD per year.*Firmadealde/).waitFor();
    await checkReach();
    await click("Continue to Stripe");
    await page.waitForURL("https://checkout.stripe.com/example");
    assert.equal(payload.plan, "Annual");
    assert.equal(payload.listing.price, 414000);
    assert.deepEqual(Object.keys(payload.listing).sort(), [
      "price",
      "summary",
      "title",
    ]);
    status = "open";
    await page.goto(base + "/create-listing?checkout=cancel");
    await page.getByText(/Checkout canceled/).waitFor();
    await page.getByRole("button", { name: "Continue to Stripe" }).waitFor();
    await checkReach();
    status = "processing";
    await page.goto(base + "/create-listing?checkout=success");
    await page.getByText(/Waiting for payment confirmation/).waitFor();
    assert.equal(await page.getByText(/Manage your listing/).count(), 0);
    status = "active";
    await page.getByText("Manage your listing").waitFor();
    await page.getByRole("link", { name: /Check subscription/ }).click();
    await page.getByRole("button", { name: "Manage subscription" }).waitFor();
    status = "canceled";
    await page.goto(base + "/pricing", { waitUntil: "networkidle" });
    await page
      .getByRole("button", { name: "Continue listing" })
      .first()
      .click();
    await page.getByRole("button", { name: "Continue to Stripe" }).waitFor();
    assert.equal(
      await page
        .getByRole("button", { name: "Choose Monthly" })
        .getAttribute("aria-pressed"),
      "true",
    );
    console.log(
      "Checkout payload, cancellation, delayed confirmation, portal and resubscription passed",
    );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
