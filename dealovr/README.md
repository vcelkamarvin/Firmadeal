# Dealovr US marketplace preview

[Public demo](https://dealovr.vercel.app) · [Seller experience](https://dealovr.vercel.app/sell) · [Brand and art](ART.md)

Sellers can start with an industry and annual owner earnings or enter their own asking price. The estimate opens a prefilled private draft. Returning sellers can resume from the home page. Editing the valuation refreshes suggested text and pricing while preserving manual changes. Optional details and sample photos can be skipped. By default the last step saves a local demo submission. See [Stripe setup](BILLING.md) for subscriptions and public listings.

## Public seller listings

After Stripe confirms payment, review the details and photos, confirm permission and choose Publish listing. The dedicated listing address opens the business and the private conversation panel. Seller listings appear above clearly labeled samples on the home page and in marketplace search. Photos are converted to WebP. No sample photos are shared automatically. Higher tiers receive placement priority. The dedicated production project allows selected public pages to be indexed. Sample and individual seller listings remain excluded. See the [US search strategy](SEO-STRATEGY.md).

Manage the live listing from Dashboard → Listings. Pausing or marking it sold removes it from the public results, detail page and photo endpoint. Manage renewal separately under Plan. The Plan page also issues a one-time recovery code for restoring billing, seller messages and publication controls on another device. Drafts remain browser-local. The first release handles one listing per subscription. Save the code before losing access to this browser.

## Private previews and messaging

Sellers can share a snapshot from step 3 without picking a plan. The preview has a separate, explicit action. Buyers see the title, summary and asking price. Sellers can optionally add a private notification email. Edits to the local draft do not change a shared snapshot. Share the link directly with a buyer. Open Messages in the original browser to read or reply, refresh a conversation, or delete a preview and its threads.

The US production project uses a dedicated private Vercel Blob store for this feature. The server requires BLOB_READ_WRITE_TOKEN. An unlisted link grants access to the snapshot for seven days. The browser holds a session cookie and a local list of links. The API separates buyer conversations by cookie. Clearing cookies loses access to existing threads and seller controls. The server checks expiration on read and sets a storage TTL on writes. Use only sample data. A buyer may include a reply email and an indicative USD offer. The seller sees unique browser counts and the time to the first offer for their latest private preview. Dealovr sends email alerts for messages, offers and seller replies when a recipient and Resend credentials are available. Private preview links stay out of email. The preview does not verify identities or moderate listings. Before wider release, add persistent abuse prevention, account recovery and support for reporting content. The in-memory burst limit is per instance.

## Local development

Run these commands from the dealovr directory with Node 22. The repository root remains the DACH application.

```sh
npm ci
npm run dev -- -p 3187
```

In a separate shell, run npm run typecheck, npm run lint, npm test and npm run build. The browser scripts require Playwright and its Chromium installation. Use a disposable browser profile. These tests exercise only simulated transactions.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tests/browser.cjs
node tests/buyer.cjs
node tests/seller.cjs
node tests/conversions.cjs
node tests/onboarding.cjs
node tests/checkout.cjs
```

The BASE variable selects a preview origin. The default is http://localhost:3187. WIDTHS sets a comma-separated list for browser.cjs. SHOTS can point to an existing screenshot directory. Check search, card carousels, seller valuation through submission, saved comparisons, messages and the sample NDA. Reset demo state from dashboard settings.

For the optional online test, point BASE at an isolated server configured with private storage and run node tests/sharing.cjs. It creates a sample link, tests a seller and two buyers in separate contexts, and revokes the link. It writes real temporary storage records.

## Deployment and separation

The standalone Next.js build lives in this repository to share Firmadeal logic without exposing DACH routes, assets, environment variables, cookies, user data or billing. sync.mjs takes the canonical input and financial functions from ../src/lib at build time. Edit the originals and rerun both test suites. The US build uses boundedText, monthlyPayment and commission. The listings, seller templates, geography, price plans, SDE assumptions and user interface belong to Dealovr. The root TypeScript and ESLint tools exclude this independently built app.

Use a new empty staging directory for each deployment to avoid stale files. stage.mjs copies a limited set of build inputs. It excludes local environment files, private documentation and parent project configuration.

```sh
stage="$(node stage.mjs)"
cd "$stage"
vercel link --yes --project dealovr --scope talent24
vercel project inspect --non-interactive
# Check the linked project is talent24/dealovr, prj_GGtdyF7pYWFcohCyg0l5uIvq2GVM
vercel deploy --prod --scope talent24 --yes --non-interactive
```

The stable Vercel alias is the production slot of the isolated demo project. Do not deploy from the repository root. No DNS records were changed. Dealover.com has an existing [registry record](https://rdap.verisign.com/com/v1/domain/dealover.com). Verify ownership and brand clearance before moving the canonical host. Only the dedicated production project serves a populated sitemap and indexable public pages. Other deployments retain noindex and an empty sitemap. Keep the public allowlist in core/seo.ts in sync with tests/seo.cjs.

## Customer journeys and limits

- Home and catalog lead to a detail page without an account. Search and filters are URL-based. Zoom from state to city by filtering. ZIP search covers fixture cities only. Map markers and radius calculations use representative city ZIP centroids. State shapes use US Atlas 3.0.1 and point data uses zipcodes 8.0.0. See the accompanying license files.
- All 100 offers are fictional. The 28 industry templates, time series, dates, terms and statuses are deterministic examples. Representative photos recur across some galleries. See CREDITS.json and the [Unsplash license](https://unsplash.com/license). Replace both sizes of each image with approved material before publication.
- Buyers compare up to four businesses and model first-year debt costs. On sample listings the form explicitly contacts the Dealovr team about similar businesses. The server sends the inquiry, budget and buyer’s reply address to DEALOVR_TEAM_EMAIL and the browser saves a copy after the provider accepts the email. See [email configuration](BILLING.md#transactional-email). Sample document requests and matching tools are simulations. Profiles, sample uploads and event logs stay in the local browser. Messages on shared previews and published listings use separate online storage. Never enter private data.
- Sellers can enter two values for a first estimate, refine it and prepare a private draft. The template uses supplied facts. Missing fields are left editable. This is a local template, with no external AI or background job. There is one draft per browser. The plan picker simulates checkout and sends no data to Stripe. Simulated submission never publishes a listing.
- US admin pages require a server-side DEALOVR_ADMIN_PASSWORD and HTTP Basic credentials with user admin. They fail closed on the public deployment. The local funnel counts ordered events within a 30-minute session and cannot measure customers across devices. Do not equate simulated checkouts with subscription revenue. Internal scenario models are assumptions. The optional DACH admin link is behind FIRMADEAL_MARKET_SWITCH=1. It aggregates only published DACH counts, keeping US demos out of real totals. [Offline prospect queue](https://github.com/vcelkamarvin/firmadeal-lead-engine/tree/feat/dealovr-us/lead_engine/us) runs separately. No campaigns are scheduled.

## Before real customer use

1. Confirm domain, trademark, data use permissions and legal notices. Commission comparisons exclude legal, professional, financing and closing expenses. Validate fees, tax treatment and renewal disclosures for the product offered.
2. Provision isolated US authentication and storage. Require verified sessions, account-level authorization, role checks and an audit log. infra/us.sql is a draft migration for a separate US database, never applied. Test storage isolation, document approvals and revocation against real RLS before allowing uploads. infra/services.ts contains a short-lived URL authorization contract and sample email copy. It has no production adapters.
3. Replace fixtures with owner-approved records. Validate the business schema server-side, store monetary values as integer cents, check photo rights and require moderation before publication. Add verified owner identity, restricted data rooms, e-signatures, and an authorized review workflow. External integrations and customer messaging remain disconnected.
4. Configure independent US Supabase URL, public and server-only credentials, Stripe test credentials, product IDs, signed webhook handling and transactional mail credentials. Implement real checkout reconciliation and idempotent entitlements in a separate sandbox. The local marketplace works without credentials. Shared previews need the dedicated US Blob store. No DACH secrets should be copied.
5. Connect consent-aware US analytics and anonymized aggregate reporting. Recheck privacy and indexing on reviewed live inventory only. Add CI for the US project independently of Firmadeal CI.

## Evidence and design decisions

The design combines the industry and location browsing of [BizQuest](https://www.bizquest.com/), discovery and saved intent on [Zillow](https://www.zillow.com/), and seller-first valuation on [Baton](https://www.baton.com/). Long link directories make first-time buyers scan unrelated sectors. Prioritize a small set of primary filters and put financial explanations on detail pages. Preserve the Firmadeal estimate-to-draft flow and direct successor preferences, replace German geography, EUR valuations and listing entitlement rules with US-specific examples. Keep verification and actual escrow separate. Candidates for later evaluation include [Persona](https://withpersona.com/), [Plaid](https://plaid.com/), [Docusign](https://www.docusign.com/) and [Escrow.com](https://www.escrow.com/). No relationship is implied.

core/market.ts contains 16 US sectors from the full-year 2025 sector section of [BizBuySell data tables](https://www.bizbuysell.com/insight-report-data-tables/). An average cash flow multiple times normalized owner earnings gives a point estimate. The sector median time on market differs from the overall 170-day median time to close in the [2025 recap](https://www.bizbuysell.com/blog/2025-year-in-review/). Neither predicts an individual sale. The historical middle-half reference for selected detail pages uses sold-business quartiles from 2021–2025 for [cleaning](https://www.bizbuysell.com/learning-center/valuation-benchmarks/cleaning-janitorial/), [HVAC](https://www.bizbuysell.com/learning-center/valuation-benchmarks/hvac/) and [coffee shops](https://www.bizbuysell.com/learning-center/valuation-benchmarks/coffee-shops-cafes/).

Test the next-owner headline against a sale-price question. Measure estimates completed per seller visit. Separately test a compact valuation result against one with a fee breakdown. Measure draft starts and completed previews. Keep each experiment isolated and do not infer conversion lift from the browser demo.
