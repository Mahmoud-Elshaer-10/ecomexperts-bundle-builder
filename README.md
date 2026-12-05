# EcomExperts Bundle Builder

Frontend take-home, Test ID 47807. Milestone 1 provides the React scaffold and quality checks.

## Local setup

Use Node.js 24 and npm. Run `npm ci`, then `npm run dev` for the development server. Run `npm run build` to produce `dist/` and `npm run preview` to serve the built files locally. The current scaffold runs independently of an API.

The required catalog integration will use JSON Server in development and bundle the same `data/db.json` catalog for static production. Both paths will use the same validation.

## Quality checks

Run `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`, and `npm run build` locally. GitHub Actions runs the same checks on pushes and pull requests. Playwright will cover the first complete builder flow once the catalog and interactions are available.

## Design and pricing decisions

- The primary desktop frame governs the two-column layout. The mobile reference guides stacking and spacing. Steps 2–4 extend the primary accordion and card patterns because their expanded states are incomplete.
- The first Next button reads **Next: Choose your plan**, following the written order and the primary frame.
- Wyze Cam Pan v3 uses the primary product card’s $34.98 sale price and $39.98 compare-at price per unit throughout. The reference review line and aggregate totals differ from the catalog-based calculations.
- One-time hardware and shipping totals stay separate from recurring plan charges. The free shipping offer applies once to orders containing hardware. Its $5.99 reference price contributes to one-time savings. Financing retains its visual slot with an availability message and uses payment figures only when terms are supplied.
- Cam Unlimited is an optional single subscription. One free Sense Hub is included and counted as a selected product while a Motion Sensor is selected. The last sensor removal also removes the included hub.
