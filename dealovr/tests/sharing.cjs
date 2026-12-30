const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://localhost:3191";
(async () => {
  const browser = await chromium.launch();
  const owner = await browser.newPage({
    viewport: { width: 1280, height: 950 },
  });
  const buyer = await browser.newPage({
    viewport: { width: 390, height: 844 },
  });
  const other = await browser.newPage();
  let id;
  // Opt in explicitly. Only Resend’s delivery simulator may receive test email.
  const simulateDelivery = process.env.RESEND_DELIVERY_TEST === "1";
  const tag = Date.now().toString(36);
  const buyerEmail = simulateDelivery
    ? "delivered+buyer" + tag + "@resend.dev"
    : "buyer@example.com";
  const sellerEmail = "delivered+seller" + tag + "@resend.dev";
  const click = (p, name) =>
    p.getByRole("button", { name, exact: true }).click();
  const wait = async (p, loc) => {
    await loc
      .or(p.locator("main [role=alert]"))
      .first()
      .waitFor({ timeout: 15000 });
    if (await p.locator("main [role=alert]").count())
      throw Error(await p.locator("main [role=alert]").first().innerText());
  };
  const shot = async (p, key) => {
    if (process.env.SHOTS)
      await p.screenshot({
        path: process.env.SHOTS + "/" + key + ".jpg",
        quality: 90,
      });
  };
  try {
    await owner.goto(base, { waitUntil: "networkidle" });
    await click(owner, "Try an example");
    await click(owner, "Get my free valuation");
    await click(owner, "Create my private draft");
    await click(owner, "Photos & price");
    await click(owner, "Preview listing");
    await owner.locator(".shareOption summary").click();
    if (simulateDelivery) {
      console.log("Resend delivery simulator tag", tag);
      await owner.getByLabel("Email for buyer messages").fill(sellerEmail);
    }
    await click(owner, "Create preview link");
    const link = owner.getByLabel("Preview link");
    await wait(owner, link);
    const url = await link.inputValue();
    id = url.split("#")[1];
    assert.match(id, /^[a-f0-9]{64}$/);
    if (simulateDelivery)
      await owner.getByText("Email alerts are on for this preview.").waitFor();
    await owner.goto(base + "/dashboard/messages");
    await owner.locator(".sharedLinks a").first().click();
    await wait(owner, owner.getByText("Buyer messages"));
    await buyer.goto(url);
    await wait(buyer, buyer.getByLabel("Your question"));
    await buyer.getByLabel("Reply email").fill(buyerEmail);
    if (simulateDelivery) {
      await buyer
        .getByLabel("Your question")
        .fill("Could we talk about a transition?");
      await click(buyer, "Send message");
      await wait(buyer, buyer.locator(".transcript .mine"));
      await buyer.getByLabel("Offer in USD").waitFor();
    }
    await buyer.getByLabel("Offer in USD").fill("395000");
    await buyer
      .getByLabel("Your question")
      .fill("What training would be included?");
    await buyer.getByLabel("Offer details").fill("Close in 60 days.");
    await click(buyer, "Send offer");
    await wait(buyer, buyer.locator(".transcript .mine").last());
    await buyer
      .locator(".transcript")
      .getByText("What training would be included?")
      .waitFor();
    await click(owner, "Refresh");
    await wait(owner, owner.getByText("What training would be included?"));
    await owner.getByText(buyerEmail).first().waitFor();
    await owner.getByText(/Indicative offer · \$395,000/).waitFor();
    await owner.getByText(/Terms · Close in 60 days/).waitFor();
    assert.match(
      await owner.locator(".previewStats").innerText(),
      /First offer in under 1 hour/i,
    );
    await owner.locator("main textarea").fill("Two weeks of on-site training.");
    await click(owner, "Send message");
    await wait(owner, owner.locator(".transcript .mine"));
    await shot(owner, "shared-owner");
    await buyer
      .getByText("Two weeks of on-site training.")
      .waitFor({ timeout: 30000 });
    await buyer.reload();
    await buyer.getByLabel("Reply email").waitFor();
    assert.equal(
      await buyer.getByLabel("Reply email").inputValue(),
      buyerEmail,
    );
    await shot(buyer, "shared-buyer");
    await other.goto(url);
    await wait(other, other.locator("main textarea"));
    assert.equal(await other.locator(".transcript>div").count(), 0);
    const unauthorized = await other.request.post(base + "/api/inquiries", {
      headers: { origin: base },
      data: { action: "revoke", id },
    });
    assert.equal(unauthorized.status(), 403);
    owner.once("dialog", (d) => d.accept());
    await click(owner, "Stop sharing and delete messages");
    await wait(owner, owner.getByText("Preview deleted"));
    id = null;
    await buyer.reload();
    await buyer
      .getByText(/expired or the owner stopped/)
      .waitFor({ timeout: 10000 });
    console.log(
      "Shared preview, private inquiry, seller reply, third-party isolation, revocation passed",
    );
  } finally {
    if (id)
      await owner.request
        .post(base + "/api/inquiries", {
          headers: { origin: base },
          data: { action: "revoke", id },
        })
        .catch(() => {});
    await browser.close();
  }
})().catch((e) => {
  console.error(e.message.replace(/[a-f0-9]{64}/g, "[preview]"));
  process.exit(1);
});
