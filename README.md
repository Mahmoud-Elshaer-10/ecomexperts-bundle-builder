# EcomExperts Bundle Builder

Frontend take-home, Test ID 47807. Milestone 2 adds the catalog, original design assets, and bundle state and pricing logic to the React scaffold.

## Local setup

Use Node.js 24 and npm. Run `npm ci`, then `npm run dev` to start Vite and JSON Server together. Vite proxies `/api/catalog` to JSON Server's `/catalog` resource. API failures surface a retryable error in the app.

Run `npm run build` to produce `dist/` and `npm run preview` to serve it locally. The production build includes the catalog from `data/db.json` and works on a static host without an API server. Both modes use the same validation logic and catalog source.

## Quality checks

Run `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`, and `npm run build` locally. GitHub Actions runs the same checks on pushes and pull requests. Playwright will cover the first complete builder flow once the catalog and interactions are available.

## Design and pricing decisions

- The primary desktop frame governs the two-column layout. The mobile reference guides stacking and spacing. Steps 2–4 extend the primary accordion and card patterns because their expanded states are incomplete.
- The first Next button reads **Next: Choose your plan**, following the written order and the primary frame.
- Wyze Cam Pan v3 uses the primary product card’s $34.98 sale price and $39.98 compare-at price per unit throughout. The reference review line and aggregate totals differ from the catalog-based calculations.
- One-time hardware and shipping totals stay separate from recurring plan charges. The free shipping offer applies once to orders containing hardware. Its $5.99 reference price contributes to one-time savings. Financing retains its visual slot with an availability message and uses payment figures only when terms are supplied.
- Cam Unlimited is an optional single subscription. One free Sense Hub is included and counted as a selected product while a Motion Sensor is selected. The last sensor removal also removes the included hub.
- Color variants share the unit prices shown on their product cards. The doorbell has a single variant because the take-home design shows a single option. Hardware quantities are capped at 99 per variant (the included hub is capped at one).

## Assets and typography

- `public/assets/` contains the original PNGs and SVGs from the primary design. The v4 Grey and Black variants and Pan v3 Black use the supplied 48 × 48 variant art, which is lower resolution than the default hero images. Identical SVG exports share a local file.
- Figma uses Gilroy and TT Norms Pro. The required weights are listed by commercial suppliers, and public repository redistribution permission has not been established. The prototype uses a system sans-serif stack and ships no font files. [Gilroy family](https://www.myfonts.com/collections/gilroy-font-radomir-tinkov/) · [TT Norms Pro licensing](https://typetype.org/licensing/)
