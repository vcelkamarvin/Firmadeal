# Firmadeal DE | Inline checkout

The checkout stays closed without explicit configuration. The short guide uses its own endpoint /api/buch. The paid page no longer collects reservations. Existing confirmation links continue to work. Until checkout is enabled, /ebook/start sends traffic to the free offer. Earlier seller-intent data cannot be compared to the simplified email-only form.

## Verification

Run npm ci, npm run lint, npm run typecheck, npm test and npm run build on Node 22. The book tests use real signature checks, a local PGlite database, a generated test-only PDF and a simulated Stripe API. They do not prove that Stripe has processed a payment.

## Isolated test deployment

1. Set EBOOK_DE_MODE=sandbox, EBOOK_DE_ORIGIN to the exact HTTPS preview origin without trailing slash and EBOOK_DE_ACCESS_PASSWORD to a strong random 32–128 character password using letters, digits or ._~-. The HTTP Basic username is sandbox. Use a protected preview with webhook access only for the signed endpoint. Keep production credentials and the actual book out of this deployment.
2. In an isolated Supabase project apply test-only.sql, then upload the output of node docs/ebook-de/test-file.mjs /tmp/test-de.pdf to the private fd-ebook-de-test bucket as test-de.pdf. Set EBOOK_DE_DB and EBOOK_DE_SERVICE for that project. Never expose the server key to clients.
3. Set EBOOK_DE_SK and EBOOK_DE_PK to matching Stripe sandbox keys. Set EBOOK_DE_PRICE to the one-time inclusive EUR 38.00 test price, price metadata edition=fd-de-kompakt-2027-48, product tax code txcd_10302000. This profile requires a test calculation for DE of 249 cents included VAT and a German head office. These are assumptions for one test scenario only. A different seller tax regime needs an adapted profile.
4. Configure /api/ebook/webhook with its own EBOOK_DE_ENDPOINT signing secret. Events are checkout.session.completed, checkout.session.expired, checkout.session.async_payment_succeeded, checkout.session.async_payment_failed, payment_intent.payment_failed, charge.refunded and charge.dispute.created. Use the existing SDK version 2025-02-24.acacia for event payloads. Keep listing webhooks separate.
5. On /ebook verify the embedded card form, a decline and recovery, valid payment, duplicate delivery of the event, one private download, a second attempt, expired access and a refund before download. Check on a phone and desktop. No email confirmation is necessary. Validate the session cookie is retained, no redirect occurs, and a different browser cannot retrieve the file.
6. For production review cross-border handling, digital delivery terms, tax position, pricing and book permissions. Do not enable until sandbox acceptance is recorded. Provision after-approval.sql separately on the approved production database, with a private fd-ebook-de-private bucket containing fd-de-kompakt-2027-48.pdf. Set EBOOK_DE_PDF_SHA256 to the approved file digest. Replace test credentials with dedicated production values and use the exact production origin. EBOOK_DE_APPROVAL and live mode are separate release gates in config(). A mismatch after capture requires manual review. There is no automated live refund.
7. For rollback after opening payments switch to live-drain first. Keep delivery and signed webhook handling available for outstanding orders. Use drain for the sandbox. Never roll back past the checkout while paid downloads are outstanding.

Email acceptance means Resend accepted the message. It does not confirm delivery to the user's inbox.
