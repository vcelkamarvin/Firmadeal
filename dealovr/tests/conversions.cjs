const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://localhost:3187";
(async () => {
  const browser = await chromium.launch();
  try {
    const errors = [];
    async function page(width) {
      const p = await browser.newPage({
        viewport: { width, height: width < 600 ? 844 : 980 },
      });
      p.setDefaultTimeout(15500);
      p.on("pageerror", (e) => errors.push(String(e)));
      return p;
    }
    const snap = async (p, key) => {
      await p.waitForTimeout(300);
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "overflow " + key,
      );
      if (process.env.SHOTS)
        await p.screenshot({
          path: process.env.SHOTS + "/" + key + ".jpg",
          quality: 90,
        });
    };
    const click = (p, name) =>
      p.getByRole("button", { name, exact: true }).click();
    const go = async (p, path) => {
      await p.goto(base + path, { waitUntil: "networkidle" });
    };
    for (const width of [1440, 390]) {
      const p = await page(width);
      await go(p, "/login");
      await snap(p, "start" + width);
      await p.getByRole("button", { name: /Buy a business/ }).click();
      await p
        .getByRole("combobox", { name: "Industry", exact: true })
        .selectOption("Cleaning");
      await p.getByLabel("Max price ($)").fill("990000");
      await snap(p, "match" + width);
      await p.locator("main .primary").click();
      await p.waitForURL(/businesses\?/);
      await p.locator("article").first().waitFor();
      await snap(p, "market" + width);
      await go(p, "/");
      await p.locator("#browse").evaluate((x) => x.scrollIntoView());
      await snap(p, "cards" + width);
      await p.locator(".cardActions a").first().click();
      const msg = p.locator("dialog textarea");
      await msg.fill("Can I visit on Friday?");
      await click(p, "Handover");
      await p.keyboard.press("Escape");
      await p.reload({ waitUntil: "networkidle" });
      await p
        .locator(width < 940 ? ".stickyContact .primary" : ".panel .primary")
        .click();
      assert.match(await msg.inputValue(), /Friday.*\sWould you/);
      await p.getByLabel("Display name").fill("Test");
      await click(p, "Send demo message");
      await p.locator(".threadLink").click();
      await p.getByLabel("Reply as buyer").fill("Thanks in advance.");
      await click(p, "Send demo reply");
      await p.getByText("Thanks in advance.").waitFor();
      await snap(p, "inbox" + width);
      console.log(
        width,
        "onboarding, card inquiry, restored draft, inbox passed",
      );
      await p.close();
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
