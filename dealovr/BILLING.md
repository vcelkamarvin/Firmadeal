# Dealovr subscriptions

Use only the dedicated talent24/dealovr deployment. The European application shares the Stripe account but has separate products and configuration. No keys belong in the repository or browser.

## Deployment checklist

1. Deploy the site in preview mode. Check that GET /api/billing/status returns disabled and that the private US Blob store is available. The project needs BLOB_READ_WRITE_TOKEN. Use a separate store for tests.
2. In Stripe test mode, supply DEALOVR_STRIPE_SECRET_KEY and use a test customer portal configuration with cancellation enabled and plan changes disabled. Test mode can use inline prices. Use a separate test webhook secret for signed event tests. Verify the complete flow with Stripe test data before enabling live checkout.
3. Check the business address, Stripe Tax readiness and relevant tax registrations in the live account. Live Checkout collects the billing address and uses automatic tax. All three live prices use exclusive tax. Check product tax code txcd_10701000 (Website Advertising).
4. Register the event destination below on the deployed US site. Store its signing secret as DEALOVR_STRIPE_WEBHOOK_SECRET and a restricted server key as DEALOVR_STRIPE_SECRET_KEY, both as sensitive production variables. Allow Checkout Sessions read/write, subscription, price, product, invoice and charge reads, plus portal configuration reads and portal session creation. Confirm access in test mode.
5. Verify the manual review and fulfillment process, support for recovering customer access and the services offered by each plan. The preview has no automatic marketplace publication, identity recovery or email delivery. Until those services are ready, keep DEALOVR_STRIPE_LIVE unset.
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

### Review and limitations

Starting Checkout saves the title, summary and asking price in the private billing record under billing/{mode}/{owner}.json. Only review paid, active records after checking the current Stripe subscription. Local edits and photos stay on the original device. The owner value is a browser token hash. Clearing cookies or changing browsers loses self-service access. Check for an existing subscription before helping a returning seller repurchase. The dashboard draft status is local. Use server billing status for paid access.

Run npm test for local server integration tests with an isolated Stripe API fixture and memory storage. Run node tests/checkout.cjs for the browser flow with simulated Checkout responses. Neither creates Stripe objects.
