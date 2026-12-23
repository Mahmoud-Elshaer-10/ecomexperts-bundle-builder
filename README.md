# EcomExperts Bundle Builder

A responsive front-end take-home for configuring a Wyze security bundle. Four accordion steps share product selections with a live review of quantities, one-time costs, and monthly charges.

## App preview

On desktop, the order review sits beside the builder. On mobile, the cards stack in a single column with the review below the four steps.

<p>
  <a href="docs/screenshots/desktop.png"><img src="docs/screenshots/desktop.png" width="74%" alt="Desktop camera selection and order review showing separate one-time and monthly totals"></a>
  <a href="docs/screenshots/mobile.png"><img src="docs/screenshots/mobile.png" width="24%" alt="Mobile camera cards with color choices, quantity controls and prices"></a>
</p>

## Local setup

Use Node.js 24.15.0 or later within the 24.x release line and npm.

Install dependencies and start development.

```sh
npm ci
npm run dev
```

- Vite serves the app at [http://localhost:5173](http://localhost:5173) and proxies `/api/catalog` to JSON Server.
- The read-only JSON Server catalog is available at [http://127.0.0.1:3001/catalog](http://127.0.0.1:3001/catalog).

Build and preview the production app.

```sh
npm run build
npm run preview
```

The build writes to `dist/`. Preview serves it at [http://localhost:4173](http://localhost:4173).

## Technical decisions

- React components separate the accordion, product cards, and review panel. TypeScript defines the catalog and bundle actions, and Vite provides both the development server and the static build.
- React Context with `useReducer` shares variant quantities between the builder and the review. Counts and totals derive from the same state, so changes in either view stay in sync.
- CSS Modules scope component styles. Shared design tokens keep colors, typography, and spacing consistent across the responsive layouts.
- JSON Server provides a read-only development API without a custom backend. The static build bundles the same `data/db.json` catalog and uses the same validation, so it can run without the API server.
- **Save my system for later** uses `localStorage` to keep one configuration in the current browser without an account. On return, the app restores quantities, active variants, and the open step, then recalculates prices and the required hub from the current catalog. Missing or unreadable saves fall back to catalog defaults.

## Design and pricing

- The primary desktop frame guides the two-column layout. The secondary desktop frame informs the stacked review when space is limited, and the mobile reference guides phone spacing. Cameras opens by default at every width. The first Next button reads **Next: Choose your plan**, matching the written step order. Steps 2–4 extend the existing patterns where expanded designs are incomplete.
- Color variants share unit prices and have independent quantities. Purchasable hardware is capped at 99 units per variant, and a color can be active at zero quantity. The doorbell offers the single option shown in the design.
- Wyze Cam Pan v3 uses the primary product card’s $34.98 sale price and $39.98 compare-at price per unit. The catalog-based review line and totals therefore differ from the design reference.
- Prices use integer cents. Monthly charges stay separate from one-time hardware and shipping totals. Free shipping applies once to any bundle with hardware, and its $5.99 reference price contributes to one-time savings.
- Cam Unlimited is optional and limited to one subscription. Selecting a Motion Sensor includes one free Sense Hub and counts it as a selected product. Removing the last sensor removes the hub.

## Limitations and trade-offs

For a valid bundle, Checkout displays **System confirmed.** in the review panel. The prototype has no order or payment integration, and the review panel displays **Financing details unavailable**.

The locally hosted Outfit variable font approximates Gilroy and replaces TT Norms Pro in checkout. It is distributed under the SIL Open Font License 1.1. [Bundled license](public/assets/fonts/OFL-Outfit.txt) · [Google Fonts source](https://github.com/google/fonts/tree/main/ofl/outfit)

The review panel retains the Figma colors for visual fidelity. On its `#EDF4FF` background, the following text falls below the WCAG 2.2 AA minimum of 4.5:1 for normal text. A darker compare-at color, `#66707A`, would reach 4.56:1. [WCAG contrast criterion](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)

| Review text      | Color     | Contrast |
| ---------------- | --------- | -------: |
| Compare-at price | `#6F7882` |   4.05:1 |
| Category heading | `#A8B2BD` |   1.94:1 |
| Savings callout  | `#0AA288` |   2.90:1 |

## Testing

```sh
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build
```

After installing dependencies, install the Chromium headless shell and run the end-to-end tests against a fresh build.

```sh
npx playwright install --only-shell chromium
npm run build
npm run test:e2e
```

Playwright starts the preview server at `http://127.0.0.1:4173`. The suite covers desktop bundle flows and mobile accordion regressions at 390 px and 320 px. It checks that touch and keyboard navigation keep the destination visible, preserve focus and Tab order, and retain selections. It also checks that scroll position stays put when the destination is already visible or when a saved step is restored. The HTML report is written to `playwright-report/`, with failure screenshots and traces in `test-results/`.

GitHub Actions runs lint, formatting, type checking, Vitest, the production build, and Chromium tests on pushes to `main` and pull requests targeting `main`.
