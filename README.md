# EcomExperts Bundle Builder

Frontend take-home. The interactive builder includes four accordion steps, a responsive review panel, synchronized variant quantities, and a way to save the system for later. Checkout confirms the current configuration in the review panel when the bundle contains a valid selection.

## Local setup

Use Node.js 24.15.0 or later within the 24.x release line and npm. Run `npm ci`, then `npm run dev` to start Vite and a read-only JSON Server together. Vite proxies `/api/catalog` to JSON Server's `/catalog` resource. API failures surface a retryable error in the app.

CSS source maps are enabled in development so browser DevTools can link styles back to their source files.

Run `npm run build` to produce `dist/` and `npm run preview` to serve it locally. The production build includes the catalog from `data/db.json` and works on a static host without an API server. Both modes use the same validation logic and catalog source.

## Saving your system

**Save my system for later** stores one configuration in the current browser for this site. Click Save again to replace it after editing. The app restores the saved variant quantities, active variants, plan selection, and open step after loading the catalog. Prices, savings, and the required hub are recalculated from the current catalog. If the catalog changes, removed entries are ignored and quantities follow the current limits. When storage is unavailable or the snapshot is unreadable, the builder opens with catalog defaults.

## Quality checks

Run `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`, and `npm run build` locally. GitHub Actions runs these checks and the Chromium end-to-end suite on pushes to `main` and pull requests targeting `main`.

## End-to-end tests

After `npm ci`, install the Chromium headless shell once, then build the app and run Playwright.

```sh
npx playwright install --only-shell chromium
npm run build
npm run test:e2e
```

Playwright starts and stops a preview server for the production build on port 4173. Rebuild after changing app code. Each test starts with an isolated browser context and empty storage. The suite includes desktop journeys and an emulated mobile viewport. The HTML report is written to `playwright-report/`, and failure traces and screenshots go to `test-results/`.

## Design and pricing decisions

- The primary desktop frame governs the two-column layout. Frame 1736 is a separate desktop composition at the same 1440 px width. Its stacked review is a useful pattern when the available width falls below the 999 px needed for both panes and their gap. The mobile reference guides phone spacing. Steps 2–4 extend the primary accordion and card patterns because their expanded states are incomplete.
- Cameras opens by default at every width, so the expanded view is taller than the collapsed mobile reference. Quantity buttons use 20 px visible surfaces centered in 24 px targets. The camera cards share one enabled minus style where the sample shows conflicting treatments. Review rows reflow when their content needs more space.
- Collapsed accordion steps use downward chevrons. The active color variant stays highlighted independently of its quantity, so the selected chip can differ from the sample artwork.
- The first Next button reads **Next: Choose your plan**, following the written order and the primary frame.
- Wyze Cam Pan v3 uses the primary product card’s $34.98 sale price and $39.98 compare-at price per unit throughout. The reference review line and aggregate totals differ from the catalog-based calculations.
- One-time hardware and shipping totals stay separate from recurring plan charges. The free shipping offer applies once to orders containing hardware. Its $5.99 reference price contributes to one-time savings. The prototype displays **Financing details unavailable** in the review panel.
- Cam Unlimited is an optional single subscription. One free Sense Hub is included and counted as a selected product while a Motion Sensor is selected. The last sensor removal also removes the included hub.
- Color variants share the unit prices shown on their product cards. The doorbell has a single variant because the take-home design shows a single option. Hardware quantities are capped at 99 per variant (the included hub is capped at one).

**Color contrast and design fidelity**

The review panel uses the following text colors against its background (`#EDF4FF`):

- Compare-at prices (`#6F7882`): 4.05:1.
- Category headings (`#A8B2BD`): 1.94:1.
- Savings callout (`#0AA288`): 2.90:1.

These contrast ratios fall below the WCAG 2.2 AA minimum of 4.5:1 for normal text.

A darker compare-at price color (`#66707A`, 4.56:1) was considered, but the original Figma color was intentionally retained to honor the assignment's explicit design fidelity requirement. The remaining contrast limitations are documented as known accessibility trade-offs in the current implementation, which retains all three text colors for Figma fidelity.

## Assets and typography

- `public/assets/` contains the original PNGs and SVGs from the primary design. The v4 Grey and Black variants and Pan v3 Black use the supplied 48 × 48 variant art, which is lower resolution than the default hero images. Identical SVG exports share a local file.
- Outfit is the owner-approved substitute for Gilroy. In the manual glyph comparison, the owner marked three differences from Gilroy (`u`, `y`, and `1`). Checkout also uses Outfit in place of TT Norms Pro. Save uses a browser-synthesized italic from the upright Outfit face.
- Development and the static build both serve the official Outfit variable font locally under the SIL Open Font License 1.1. [Bundled license](public/assets/fonts/OFL-Outfit.txt) · [Google Fonts source](https://github.com/google/fonts/tree/main/ofl/outfit)
- Adjusted weights and letter spacing bring Outfit closer to the saved Figma references. Both quantity steppers use Outfit's default numerals. The Battery Cam Pro description keeps its three-line wrap at 1440 px using the 205 px reference width. The Cam Unlimited product card description keeps its two-line wrap at 390 px.
