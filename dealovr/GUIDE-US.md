# Dealovr · U.S. seller guide

Base e654a57. This change is scoped to dealovr/. No production payment path.

Place the approved U.S. PDF at private/edition/Selling-Your-Business.pdf (not tracked). Verify 48 pages and check page 31 for the Raleigh example and page 46 for the offer worksheet. Never substitute the German edition. Use Node 22. Run npm ci, npm test, npm run lint, npm run typecheck and npm run build. Start DEALOVR_DEMO=1 npm start -- -H 127.0.0.1 -p 3187. Open http://127.0.0.1:3187/seller-guide/start. Direct links are /seller-guide/free and /seller-guide. The local demo sends nothing and takes no card data. The local attachment preview is only for the loopback host.

Use a separate nonproduction test deployment. Configure GUIDE_ORIGIN (exact HTTPS origin), BLOB_READ_WRITE_TOKEN (private US store), GUIDE_TEST_KEY, GUIDE_TEST_PUBLIC, GUIDE_TEST_WEBHOOK, GUIDE_APPROVAL=us-sandbox-only. Subscribe to checkout.session.completed on /api/ebook/webhook. Verify $19.99 USD, declined card, retry, repeated webhook, refunds before download, expired link and concurrent downloads in an isolated Stripe sandbox. Verify callback on mobile. Disable GUIDE_APPROVAL to close the test. No live keys. Production checkout is rejected in code.

Free email requires GUIDE_FROM (verified US sender) and GUIDE_RESEND_KEY plus the US origin, private Blob and PDF. No newsletter enrollment. Test only with authorized addresses. Expire guide-mail/limits objects after one day through a bucket rule. Preview mail acceptance does not prove inbox delivery. The endpoint does not maintain a mailing list.

Use /seller-guide/start for the 50/50 test only when both arms are enabled. A cookie keeps the assignment for 30 days. Browser-local events carry the arm through to private listing drafts and demo submission. Compare draft starts per unique visit, then qualified listings per visitor. Exclude all simulation events. There is no live experiment dashboard or production sale.

Stage using node stage.mjs only from dealovr/. Check the private PDF has been copied and the target is talent24/dealovr. Roll back to the prior deployment and disable the approval variable if a check fails. Do not deploy from the repository root.
