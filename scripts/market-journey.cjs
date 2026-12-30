// Run with Playwright against a local build. The test stops before submitting any data.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const origin = process.env.BASE || "http://127.0.0.1:3260";
async function check(browser, width) {
  const page = await browser.newPage({
    viewport: { width, height: 960 },
    locale: "de-DE",
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  async function go(path) {
    const res = await page.goto(origin + path, {
      waitUntil: "domcontentloaded",
    });
    assert.equal(res.status(), 200, path);
    await page.evaluate(() => document.fonts.ready);
  }
  async function checkLayout(name) {
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      name + " overflows at " + width,
    );
    if (process.env.SHOTS)
      await page.screenshot({
        path: process.env.SHOTS + "/" + name + width + ".png",
      });
  }
  await go("/");
  await page.getByRole("button", { name: "Nur notwendige Cookies" }).click();
  assert.equal(
    await page.evaluate(() => localStorage.getItem("firmadeal:meta-pixel:v2")),
    "no",
  );
  const calc = page.locator(".fm-estimate");
  await calc.getByLabel("Branche", { exact: true }).selectOption("restaurant");
  await calc.locator("#fm-profit").fill("-120000");
  await calc.getByRole("alert").waitFor();
  await calc.locator("#fm-profit").fill("100000");
  await page.getByText("225.000 €", { exact: false }).first().waitFor();
  await calc.locator("#fm-factor").press("End");
  assert.match(await calc.locator("output").innerText(), /300.000/);
  assert.equal(await page.locator(".fm-logos img").count(), 5);
  await calc.getByRole("link", { name: /Mit Branche/ }).click();
  await page.locator(".fd-seller-form").waitFor();
  assert.equal(
    await page.locator('select[name="Branche"]').inputValue(),
    "Gastronomie",
  );
  assert.doesNotMatch(page.url(), /100000|300000/);
  const expectations = page.locator(".fd-seller-layout .fd-expectations");
  const offer = await expectations.innerText();
  assert.match(offer, /30\.000 Besuche/);
  assert.match(offer, /2–4 Nachrichten/);
  assert.match(offer, /Schätzung/);
  assert.match(offer, /365 Tage/);
  assert.match(offer, /87\s*€/);
  const panel = await expectations.boundingBox();
  const form = await page.locator(".fd-seller-form").boundingBox();
  assert(panel && form);
  if (width > 850) assert(panel.x >= form.x + form.width - 1);
  else assert(panel.y >= form.y + form.height - 1);
  await checkLayout("seller");
  await go("/kaeufer");
  await page.locator(".fd-first-choices button").first().waitFor();
  await checkLayout("buyer");
  await page.getByRole("button", { name: /Selbst übernehmen/ }).click();
  await page.getByLabel("Branche").selectOption("Handwerk");
  await page.getByLabel("Region").selectOption("Bayern");
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByLabel("Branche").waitFor();
  assert.equal(await page.getByLabel("Region").inputValue(), "Bayern");
  await go("/");
  const cards = page.locator(".fm-shelf article");
  const count = await cards.count();
  if (count) {
    await cards
      .first()
      .locator("img")
      .evaluate((img) => img.decode());
    if (await page.locator(".fm-more button").count()) {
      await page.locator(".fm-more button").click();
      assert((await cards.count()) > count);
    }
  }
  await checkLayout("home");
  await page.locator(".fm-search input").fill("Bremen");
  await page.locator(".fm-search select").selectOption("Bremen");
  await page.locator(".fm-search button").click();
  await page.waitForURL(/listings\?q=Bremen&region=Bremen/);
  await checkLayout("catalog");
  assert.deepEqual(errors, []);
  console.log(
    "Passed",
    width,
    "estimate, prefill, buyer draft, bank logos, cards and search.",
  );
  await page.close();
}
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [390, 1440, 320]) await check(browser, width);
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
