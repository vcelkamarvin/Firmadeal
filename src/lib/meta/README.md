# Firmadeal · Meta a měření — integration handoff (29 Dec 2026)

Base: `58b89d7c19f07947871d8aca46ad25ce8230de0d`, root application only.
No campaigns, deployment, actual requests to Meta, Stripe payments, emails, PDF changes or secrets were made by this work.
The shared files are not changed except the allocated layout, consent banner and additive measurement fields in the test-only checkout API.

## Route / experiment matrix

All routes have an exact allowlist entry, canonical and Open Graph URL verified against existing `bookMeta`, DE/US locale, per-market/per-role experiment key, and browser fixture coverage.

| Path | Experiment | Arm | View / sample | Conversion |
|---|---|---|---|---|
| /ebook/kostenlos | guide_offer_de_seller | free | ViewContent / GuideSampleViewed | Lead |
| /ebook | guide_offer_de_seller | test | same | GuideTestCheckoutOpened / GuideTestPaymentConfirmed · EUR 38 |
| /kaufguide/kostenlos | guide_offer_de_buyer | free | same | Lead |
| /kaufguide | guide_offer_de_buyer | test | same | GuideTestCheckoutOpened / GuideTestPaymentConfirmed · EUR 38 |
| /us/seller-guide/free | guide_offer_us_seller | free | same | Lead |
| /us/seller-guide | guide_offer_us_seller | test | same | GuideTestCheckoutOpened / GuideTestPaymentConfirmed · USD 19.99 |
| /us/buyer-guide/free | guide_offer_us_buyer | free | same | Lead |
| /us/buyer-guide/start | guide_offer_us_buyer | test | same | GuideTestCheckoutOpened / GuideTestPaymentConfirmed · USD 19.99 |

These are comparison arms, not randomized allocation. Use four separate Meta experiments/ad sets later; do not aggregate DE/US currency or seller/buyer conversion. Do not select test events as revenue optimization goals.

## Observable event contract

- ViewContent on eligible rendered route after explicit versioned marketing consent; GuideSampleViewed when the existing sample section enters the viewport. No automatic Meta PageView; no duplicate event for the existing anonymous aggregate counter.
- Lead only after exact free guide POST (`/api/buch` or `/api/buyer-book`) returns 2xx **and** `ok:true`. A click, submit, view, request failure or throttling is not a lead. The observation wrapper does not change the original request, response, mail handler or retry logic. Lead is **client-observed** server success, not cryptographic server attestation; a malicious direct caller of the event endpoint could forge this signal. For stricter conversion integrity, integration must arrange a signed receipt from the two existing lead handlers (outside this branch's allocated files) and server rate limits before public use.
- Test checkout opened only when the approved start response provides a signed proof and an open test dialog has a visible Stripe iframe without loading/error UI. This proves mount/visible container, not cross-origin iframe contents. Closing, failed initialization or a click alone is not opening. No test receipt or client secret goes to Meta.
- Test confirmed only after the existing `session(...receipt)` returns `paid === true` (matching test session + successful unrefunded, undisputed charge). Signatures bind event name, market, stable HMAC-derived opaque ID and expiry. Existing test-only conditions, download guard, keys, prices and email/PDF handling remain unchanged.
- Both browser and CAPI share the exact event name and ID (Pixel fourth argument `eventID`, server `event_id`). Stable signed IDs and consent-scoped session storage suppress repeated test status events; Meta deduplicates matching browser/server pair. No durable server-side queue or cross-session replay store; no retry on failed telemetry to avoid interfering with the conversion. Each guide test route is sandbox only; no Purchase path exists. CAPI derives currency and **test_amount** from existing server catalog. No revenue `value` or Purchase is sent from a test. Future real book sales require a separate live, webhook-verified payment implementation and durable deduplication (not this checkout or the unrelated marketplace Stripe webhook).
- Versioned consent cookie + existing local choice are explicit, with equal accept/reject controls, footer revocation, client and server gates, no third-party load before opt-in. All eight landing pages hide the marketplace footer in CSS; the consent banner now renders an independent, visible guide-page Cookie settings button at the bottom of the page, so withdrawal remains accessible. Withdrawal revokes Pixel, drops local attribution/test IDs and expires Meta cookies. Already-sent events cannot be withdrawn. When Pixel loading fails, consented CAPI can continue; when CAPI fails, Pixel can continue; neither blocks the underlying guide request. Pixel is deliberately suppressed on unsafe referrer/URL. CAPI always uses exact canonical path, never a user URL. No email, hashed email, telephone, form values, payment IDs, raw referrer, or arbitrary query strings enter measurement. The server uses consented browser UA + trusted forwarded IP and validated fbp/fbc if available.
- Attribution captures only allowlisted source/medium and numeric Meta campaign/adset/ad IDs; fbc from validated fbclid. Captured after opt-in, in session scope. Query and arbitrary fragment stripped from eligible page before SDK load. Suggested Meta URL template: `utm_source=facebook&utm_medium=paid_social&utm_campaign={{campaign.id}}&utm_term={{adset.id}}&utm_content={{ad.id}}` (use instagram for IG or meta for shared placements). No random allocation, no campaign created.

## Test evidence and limits

- Verified original Git tree, eight page blobs, base metadata builder, forms, Paywall, checkout and webhook. Canonical and OpenGraph route-by-route; metadata unchanged, pages intentionally noindex.
- Locally: 18/18 node tests passed (11 new measurement tests and 7 existing Stripe/guide buyer tests), strict TypeScript check of the four core TS modules passed.
- Real headless Chromium on a **local isolated fixture**, not a Next.js production/preview deployment: 8/8 routes, 28 matching Pixel/CAPI mock event pairs (3 per free, 4 per test), denied/accepted/withdrawn, failed lead, failed checkout, no event before visible mount, unpaid status, repeated paid status, synthetic CAPI failure, blocked Pixel, disabled config. Fixture uses actual tracker + CAPI validation/serialization; existing DOM and API contracts modeled from verified blobs. Mock Pixel, mock Stripe, mock lead/Meta responses; all external requests intercepted or aborted. No email/payment/real event. Command:
  - `node --disable-warning=ExperimentalWarning --experimental-strip-types --test scripts/firmadeal-meta.test.mjs scripts/firmadeal-guide-stripe.test.mjs scripts/firmadeal-buyer-books.test.mjs`
  - `PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs CHROMIUM_PATH=/path/to/chromium node scripts/firmadeal-meta-browser.mjs`
- Follow-up **actual local Next.js 16.2.9 dev render**, partial source checkout and offline minimal dependencies: all 8 actual guide pages returned HTTP 200; canonical and OG URL confirmed via browser DOM, visible cookie controls, reject→accept→withdraw, lead failure/retry, checkout start failure/retry, iframe mount, unpaid→confirmed status. 28 matched Pixel/CAPI signal IDs and no browser JS errors. Pixel SDK, Stripe SDK, CAPI endpoint and lead/checkout API responses intercepted with synthetic fixtures; no real outbound call. The first actual smoke found the existing guide CSS hides the marketplace footer (thus cookie settings); fixed in allocated CookieBanner and reran all eight successfully. Image requests returned 404 only because binary images were not materialized in the partial local checkout; original Git tree remains unmodified. Reproduce on a complete local checkout, **not preview/production**: start local dev with synthetic env values exported from `scripts/firmadeal-meta-fixture.mjs` (see mockEnv; use only dummy values, local port 38429); run `PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs CHROMIUM_PATH=/path/to/chromium node scripts/firmadeal-meta-next-smoke.mjs`. Script refuses non-loopback origin; all external browser requests blocked and Meta server endpoint is intercepted.
- No complete checkout in this runtime. Full npm ci failed with base lockfile/platform binding mismatch; offline npm install also failed on uncached package. Minimal offline dependencies allowed the actual local Next render above. Core typecheck/local dev are not a full Next production build. Combined four-branch full build and protected preview remain required to confirm concurrent UI changes, images and real sandbox integration. No production or real Meta verification claimed.

## Meta verification / controlled activation

Read-only check 29 Dec: Markifact reports **no Meta Ads connection**. Vercel confirmed the root `firmadeal.de` project owns `www.firmadeal.de`; visible env metadata showed no Meta/Pixel/CAPI named variables, without reading decrypted values. Dataset ID, token, Graph version and Test Events code not verified. Nothing configured or enabled. Do not assume a dataset is absent merely because no connection was available.

Fail closed unless all of `FD_META_MODE=live`, `FD_META_REVIEWED=yes`, `VERCEL_ENV=production`, valid `FD_META_DATASET_ID`, nonempty `FD_META_CAPI_TOKEN`, independent high-entropy `FD_META_SIGNING_KEY` (>=32 chars), versioned `FD_META_GRAPH_VERSION` are present. Do **not** set the release flags now. Token/signing key remain server-only; only dataset ID goes to browser when approved. Read-only access / test dataset with owner approval required first.

After integration, before enabling publicly:
1. Connect the Firmadeal Meta account; verify dataset ownership and connected website domain, restrict automatic events/advanced matching and inspect data-source settings. Get a CAPI access token securely (no paste into notes/logs).
2. On an isolated protected environment/dedicated test dataset, Events Manager > Test Events: run browser Pixel test with dummy inputs and CAPI test with that screen's `test_event_code`. Use synthetic UA, IP and identifiers only; never send real traffic or credentials in URLs/logs. Compare event names and IDs, confirm dedup in Test Events, consent refusal, no Purchase, currency separation. Do not assume a test_event_code prevents all downstream processing; keep this away from real visitors. The public integration intentionally has no test_event_code switch.
3. Preview smoke: all eight real routes, test checkout visible and valid Stripe sandbox confirmation with dummy cards only under explicit separate authorization, existing lead route with non-delivering fixture, metadata, CSP/referrer policy, privacy notice/consent review and browser blockers. Recheck changes from DE/US/prémium branches, especially sample IDs, lead endpoint/response and checkout dialog/iframe selectors. Add signed receipt for lead and durable event endpoint rate protection before turning the live gate on.
4. Only the joint release owner deploys the combined branches, without tracking enabled initially. Enable after approvals, not with this commit.

Current official Meta docs checked:
- https://developers.facebook.com/documentation/ads-commerce/conversions-api/deduplicate-pixel-and-server-events
- https://developers.facebook.com/documentation/ads-commerce/conversions-api/using-the-api
- https://developers.facebook.com/docs/marketing-api/conversions-api/parameters/v25.0/
- https://developers.facebook.com/docs/meta-pixel/
