# EcomExperts Bundle Builder

Frontend take-home, Test ID 47807. The interactive builder includes four accordion steps, a responsive review panel, synchronized variant quantities, and a way to save the system for later. Checkout confirms the current configuration in the review panel when the bundle contains a valid selection.

## Local setup

Use Node.js 24 and npm. Run `npm ci`, then `npm run dev` to start Vite and a read-only JSON Server together. Vite proxies `/api/catalog` to JSON Server's `/catalog` resource. API failures surface a retryable error in the app.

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
- One-time hardware and shipping totals stay separate from recurring plan charges. The free shipping offer applies once to orders containing hardware. Its $5.99 reference price contributes to one-time savings. Financing retains its visual slot with an availability message and uses payment figures only when terms are supplied.
- Cam Unlimited is an optional single subscription. One free Sense Hub is included and counted as a selected product while a Motion Sensor is selected. The last sensor removal also removes the included hub.
- Color variants share the unit prices shown on their product cards. The doorbell has a single variant because the take-home design shows a single option. Hardware quantities are capped at 99 per variant (the included hub is capped at one).

**Color contrast and design fidelity**

The original Figma comparison-price color (`#6F7882`) produces a contrast ratio of approximately 4.05:1 against the review panel background (`#EDF4FF`), below the WCAG AA recommendation of 4.5:1 for normal text.

A darker alternative (`#66707A`, 4.56:1) was considered, but the original color was intentionally retained to honor the assignment's explicit design fidelity requirement.

## Assets and typography

- `public/assets/` contains the original PNGs and SVGs from the primary design. The v4 Grey and Black variants and Pan v3 Black use the supplied 48 × 48 variant art, which is lower resolution than the default hero images. Identical SVG exports share a local file.
- Figma uses Gilroy and TT Norms Pro. The prototype self-hosts Latin Manrope under the SIL Open Font License 1.1 in both development and static production. [Bundled license](public/assets/fonts/OFL-Manrope.txt) · [Manrope upstream license](https://github.com/google/fonts/blob/main/ofl/manrope/OFL.txt)
- Product descriptions, quantity values, review hardware names, the review introduction, and the `STEP`, `REVIEW`, and `(Required)` labels use Manrope at weight 500. Savings badges use 11.75 px at weight 500 to match the reference text width more closely. The two-color Cam Unlimited name in the review uses weight 700, and its current monthly price uses weight 600. Prices on the product cards use normal letter spacing.
- At 1440 px, the Battery Cam Pro description uses 210 px to preserve the reference’s three-line wrap in Manrope. The Cam Unlimited product card description wraps to two lines at 390 px.
