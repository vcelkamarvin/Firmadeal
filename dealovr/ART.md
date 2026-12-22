# Dealovr visual library

## Brand

Use the full forest-green wordmark on white in the header, with clear space at least half the height of the symbol. Keep the shape and spacing of the original SVGs. Use `public/black.svg` and `public/white.svg` on monochrome surfaces and the doorway D in `public/icon.svg` for small square spaces. The core palette pairs forest green #164C3A with white, warm gray #F7F7F5 and ink #171717. Reserve #103A2C for primary hover states. Set headings and body in Helvetica Neue with Helvetica and Arial fallbacks. Align financial values using tabular numerals.

## Visual directions

- Use editorial workplace photography for inventory so buyers can identify the business type at a glance. The demonstration uses representative images. Source links are in CREDITS.json. Replace them only with licensed assets or owner-approved originals. Avoid customer data, visible addresses and readable business records.
- Use small American storefronts for the category and process library. The shared elevation and warm brick help customers recognize the same neighborhood business across the four steps.
- Use a single object in the foreground for each action. A tag means valuation, papers indicate a listing, people show a conversation and a key marks the handoff. Keep these out of the header and compact controls. Use the existing monochrome Lucide icons there.

## Implementation

- `app/steps.tsx` exports Steps and IndustryArt. Steps accepts a seller flag. Its seller variant uses locally stored WebPs with a per-image SVG fallback. Set useSellerMiniatures to false to switch entirely to vectors. The buyer version uses vectors. All supporting copy and links stay outside decorative images.
- IndustryArt accepts an industry name. Available variants include Cleaning, Landscaping, HVAC, Automotive, Construction, Manufacturing, Coffee shops, Restaurants, Retail, Healthcare, E-commerce, Logistics, Laundry, Technology and Home Services. New industries can reuse the building geometry and add a sign, facade and foreground object.
- Available contextual variants include Saved, Compare, Search, Financing, Documents, Matching and Handover. These cover empty states, comparison, savings, valuation, document sharing, buyer conversations and transfer. They are reusable assets, including for pages where an image is currently omitted.
- Scope all visual rules in `app/steps.css`. Check the 4-column layout above 980px, 2-column tablet layout and compact single-column presentation at 375px. Compare at the rendered size and keep all captions readable with images disabled.

## Reproducing the seller sequence

The original Higgsfield run used nano_banana_3, one square 2 × 2 sheet, at 0.75 credits for the sheet. No separate reference image or fixed seed was used. For future variants, use `public/steps-0.webp` as a visual reference. Check the current quoted cost before any new run. Do not buy extra credits automatically.

Preserve a front three-quarter view and soft diffuse light from above, matte clay brick, forest green canvas, oak, cream trim and a pure white seamless background. Use the following master prompt.

> A square sprite sheet of FOUR miniature isometric 3D illustrations in a strict 2x2 grid, centered in identical square quadrants, separate with generous pure white space and no dividing lines, no text. Four small tactile stylized dioramas of the same American brick neighborhood coffee shop, forest green awning, oak details, cream accents. Charming handcrafted clay architectural illustration, soft shadows on pure white. Upper left storefront with oversized blank price tag, upper right storefront with a listing document and two small picture cards, lower left storefront with two miniature owner and buyer figures talking outside, lower right storefront with two miniature hands exchanging a large brass key. All four compositions fully visible, front three-quarter perspective, perfectly matched scale. No text, numbers, watermarks or logos. Not photography.

Exclude readable type, logos, numerals, watermarks, photo textures, stray props, dividers and cropped edges. Keep the entire sequence in one run to hold framing and materials constant. Check that the storefront, roofline, projection and shadow match across the sheet. Reject broken anatomy or invented writing. Split the square into four equal quadrants in reading order. Export optimized 480 × 480 WebP files named `public/steps-0.webp` through `public/steps-3.webp`. Verify the seller steps and the SVG fallback before release.
