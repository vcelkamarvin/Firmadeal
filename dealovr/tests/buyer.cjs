const { chromium } = require("playwright");
const assert = require("node:assert");
(async () => {
  const browser = await chromium.launch();
  for (let width of [375, 1280, 768, 390]) {
    const p = await browser.newPage({ viewport: { width, height: 930 } });
    p.on("pageerror", (e) => console.log(e.message.slice(0, 200)));
    p.setDefaultTimeout(15000);
    await p.goto(
      (process.env.BASE || "http://localhost:3187") +
        "/businesses/specialty-coffee-shop-miami-fl",
      { waitUntil: "networkidle" },
    );
    console.log(
      width,
      await p.title(),
      await p.evaluate(() => [
        document.body.scrollWidth,
        Array.from(document.images).filter((x) => x.complete && !x.naturalWidth)
          .length,
      ]),
    );
    let snap = async (key) =>
      process.env.SHOTS &&
      p.screenshot({
        path: process.env.SHOTS + "/buy" + width + key + ".jpg",
        quality: 85,
      });
    await snap("detail");
    await p.locator(".gallery .secondary").click();
    await p.locator(".viewer .next").click();
    await p.keyboard.press("Escape");
    await p.locator("#calculator").scrollIntoViewIfNeeded();
    await p.evaluate(() =>
      document.querySelector("#calculator").scrollIntoView(),
    );
    await snap("calc");
    await p.getByText("Put down $100,000").click();
    await p.getByText("Hire a $75K manager").click();
    await p.getByText("Earn 20% less").click();
    await p.getByText("Finance 25% of the loan through the seller").click();
    console.log(
      "scenario",
      await p.locator("#calculator strong").textContent(),
    );
    await p.getByText("Ask the seller about financing").click();
    assert.equal(await p.locator("dialog").count(), 0);
    const email = p.getByLabel("Email", { exact: true });
    await email.fill("buyer@example.com");
    assert.match(
      await p.locator("#contact-seller textarea").first().inputValue(),
      /seller financing/,
    );
    await p.getByLabel("Offer amount").fill("225000");
    await p.getByLabel("Offer details").fill("Subject to financing");

    await snap("message");
    await p.getByText("Send demo offer").click();
    await p.locator(".threadLink").waitFor();
    assert.equal(await p.getByLabel("Offer amount").inputValue(), "");
    await p
      .locator("section")
      .getByText("Request financial information")
      .click();
    await p.getByText("Send demo message").click();
    await p.getByText("View document request").waitFor();
    const state = await p.evaluate(() =>
      JSON.parse(localStorage.getItem("dealovr-us-v1")),
    );
    assert.equal(state.docs[10479], "Requested");
    assert.equal(state.messages.length, 2);
    assert.match(state.messages[0].text, /225,000/);
    assert.match(state.messages[0].text, /Subject to financing/);
    assert.match(state.messages[0].text, /buyer@example.com/);
    assert.doesNotMatch(state.messages[1].text, /225,000/);
    assert.equal(state.stages[10479], "Contacted");
    console.log("ok");
    await p.close();
  }
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
