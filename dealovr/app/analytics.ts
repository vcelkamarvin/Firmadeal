export const funnels = {
  Guide: ["guide_visit", "guide_sample", "guide_email", "guide_checkout", "guide_simulation", "guide_purchase"],
  Seller: [
    "seller_page_viewed",
    "valuation_started",
    "valuation_completed",
    "listing_draft_started",
    "listing_previewed",
    "checkout_started",
    "checkout_completed",
    "demo_listing_submitted",
  ],
  Buyer: [
    "homepage_viewed",
    "marketplace_searched",
    "listing_viewed",
    "listing_saved",
    "seller_contact_completed",
    "document_requested",
    "acquisition_progress",
  ],
};
export const logKey = "dealovr-events-v1";
export function track(event: string) {
  if (typeof window === "undefined") return;
  try {
    const history = JSON.parse(localStorage.getItem(logKey) || "[]");
    if(event==="guide_visit")sessionStorage.setItem("guide-arm",location.pathname.endsWith("/free")?"free":"paid")
    history.push({
      market: "US",
      event,
      page: location.pathname.split("/")[1] || "home",
      time: new Date().toISOString(),
      variant: sessionStorage.getItem("guide-arm") || "baseline",
      stage: funnels.Guide.includes(event) ? "Guide" :
        /^(seller_registered|pricing_|photo_|listing_draft_|valuation_|checkout_)/.test(
          event,
        ) || funnels.Seller.includes(event)
          ? "Seller"
          : "Buyer",
    });
    localStorage.setItem(logKey, JSON.stringify(history.slice(-1000)));
  } catch {}
}
