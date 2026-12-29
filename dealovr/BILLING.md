# Dealovr subscriptions

Use only the dedicated talent24/dealovr deployment. The European application shares the Stripe account but has separate products and configuration. No keys belong in the repository or browser.

## Deployment checklist

1. Deploy the site in preview mode. Check that GET /api/billing/status returns disabled and that the private US Blob store is available. The project needs BLOB_READ_WRITE_TOKEN. Use a separate store for tests.
2. In Stripe test mode, supply DEALOVR_STRIPE_SECRET_KEY and use a test customer portal configuration with cancellation enabled and plan changes disabled. Test mode can use inline prices. Use a separate test webhook secret for signed event tests. Verify the complete flow with Stripe test data before enabling live checkout.
3. Check the business address, Stripe Tax readiness and relevant tax registrations in the live account. Live Checkout collects the billing address and uses automatic tax. All three live prices use exclusive tax. Check product tax code txcd_10701000 (Website Advertising).
4. Register the event destination below on the deployed US site. Store its signing secret as DEALOVR_STRIPE_WEBHOOK_SECRET and a restricted server key as DEALOVR_STRIPE_SECRET_KEY, both as sensitive production variables. Allow Checkout Sessions read/write, subscription, price, product, invoice and charge reads, plus portal configuration reads and portal session creation. Confirm access in test mode.
5. Verify publication, pausing, a buyer inquiry and recovery in a dedicated non-production deployment. Production rejects test credentials. Confirm the US storage configuration and ensure the webhook reaches the server without an authentication interstitial.
6. To enable payments set DEALOVR_STRIPE_LIVE=true only on Vercel production and redeploy. Configure DEALOVR_BILLING_ORIGIN for a custom HTTPS origin without a trailing slash. Check status and the portal on the same origin. Disabling billing also disables access to the portal through this site. Manage existing subscriptions through Stripe during any interruption.

### Live catalog

| Plan | USD | Product | Price |
| --- | --- | --- | --- |
| Monthly | 79/month | prod_VtkxghEoL8pQPz | price_1UrxRg0yoeotmkPhDYEh2bMh |
| Annual | 399/year | prod_VtkxWuYxTTY9Bs | price_1UrxRn0yoeotmkPhTZJhEyeP |
| Premium Annual | 799/year | prod_Vtkxugds3tXdNG | price_1UrxRm0yoeotmkPhWu4kGNbV |

The code pins these prices. To replace them set DEALOVR_STRIPE_PRICE_MONTHLY, DEALOVR_STRIPE_PRICE_ANNUAL and DEALOVR_STRIPE_PRICE_PREMIUM. Each price and product must have market=dealovr-us metadata and match the configured currency, amount and interval. Dealovr requests portal configuration bpc_1UrxTP0yoeotmkPhnMD6CFWG explicitly. Stripe designated it as the account default on creation. Use DEALOVR_STRIPE_PORTAL_CONFIGURATION to override. Cancellation takes effect at the end of the billing period.

### Event destination

Use https://dealovr.vercel.app/api/billing/webhook with the 2025-02-24.acacia API shape. Subscribe to these events.

- checkout.session.completed, checkout.session.async_payment_succeeded, checkout.session.async_payment_failed
- customer.subscription.created, customer.subscription.updated, customer.subscription.deleted, customer.subscription.paused, customer.subscription.resumed
- invoice.paid, invoice.payment_failed
- charge.refunded, charge.dispute.created, radar.early_fraud_warning.created

The server checks signatures and the saved binding to the Stripe session, customer, plan and subscription. A paid event for the corresponding purchase is required in live mode. Risk and refund events place access on hold for manual review. Other products cannot grant access. Re-delivery is safe.

### Seller publishing

The server keeps the latest subscription state and listing in one private Blob record. Only active paid subscriptions with a current billing period may publish. Sellers must explicitly confirm public visibility. The server validates and reduces the public fields, converts photos to WebP and stores them privately. The directory at published/{mode}/ contains opaque pointers. The catalog, photos, direct link and inbox check the canonical record for access. Pausing or marking sold hides the listing. An eligible owner can confirm Resume listing on either authorized device to restore the saved version of a paused listing. The same address, photos and unexpired conversations remain available. This action never submits local draft changes or reopens a sold listing. Cancellation at period end allows the listing to remain until expiry. Webhook reconciliation updates renewal dates and status. Replaced photos can remain in private storage and need periodic cleanup.

A seller may create a one-time recovery code under Plan. The code unlocks an encrypted browser binding. The server conditionally consumes it before setting the new browser cookie. Replacing it invalidates the previous code. A second device gains access to billing, publication controls and messages. The original browser retains access. Drafts and original uploads are local. Losing both the browser and the recovery code requires merchant assistance.

Dealovr stores conversations in the app. Notification emails include a short excerpt, the business title and any new offer amount. A reply email is required on a public listing and visible only to the participants. The seller's dashboard links directly to the conversation panel. Open conversations check for replies every 15 seconds while visible and when the tab becomes visible again. Buyer messages and offers notify the seller at the Stripe Checkout email. A seller reply notifies the buyer at the address on their latest message in that conversation. The originating browser cookie is still required. Conversations expire after 90 days of inactivity. Preview links use separate records and a seven-day expiry.

### Transactional email

Set the sending-only RESEND_API_KEY as a production secret on talent24/dealovr. The default sender is Dealovr <notifications@firmadeal.de>. DEALOVR_EMAIL_FROM can override the address within the approved domain. Keep the key out of client code, previews and development. Paid sellers need no extra address field. Private preview owners can provide an optional notification address when creating a link. The separate /api/interest endpoint sends sample inquiries only to the server-side DEALOVR_TEAM_EMAIL inbox, with the buyer’s validated email format in Reply-To. It never uses a form-supplied recipient. A sample amount is an indicative budget for a similar business. The team replies by email.

Only a committed conversation message triggers an alert. The server schedules delivery after responding, retries transient errors twice with the same idempotency key and logs a failure without addresses or message contents. The inbox remains authoritative if email is delayed or unavailable. A per-instance burst guard limits alerts to 15 per recipient and 30 per IP per minute. Private previews link to the dashboard so preview links never go to an unverified mailbox.

Run npm test for local server integration tests with an isolated Stripe API fixture and memory storage. Run node tests/checkout.cjs for the browser flow with simulated Checkout responses. Neither creates Stripe objects.
