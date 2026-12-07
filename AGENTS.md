# Repository Guidelines

## Project Requirements

- Treat the original written assignment and Figma design as the authoritative project references.
- Written requirements take precedence when they conflict with the design.
- Prioritize visual fidelity, functional correctness, responsiveness, accessibility, and maintainability.
- Do not add unrequested features, unnecessary dependencies, or abstractions.
- Document unavoidable design differences and business-rule assumptions in the README.

## Project Structure

- `src/builder/` contains the accordion, product cards, review panel, bundle reducer and selectors, and their tests. Keep variant quantities in the shared bundle state and derive totals from it.
- `src/catalog/` validates and loads the canonical catalog in `data/db.json`. Development loads it through `/api/catalog`. The static production build bundles the same data and validation.
- `src/styles/` holds shared tokens and global CSS.
- Store local images, icons, and licensed fonts in `public/assets/`. Keep the Manrope license with the font and use local paths for Figma assets.

## Design Fidelity and Responsive Behavior

- Use Frame 1735 (`68:9663`) as the primary desktop reference, the mobile frame (`74:19845`) as the mobile reference, and Frame 1736 (`70:14135`) as a secondary reference.
- Match measured Figma dimensions, spacing, alignment, typography, colors, borders, and component states.
- Before changing a visual component, compare its Figma specifications with actual browser bounding rectangles and computed CSS styles.
- After changing it, remeasure the affected elements and verify the rendered result.
- Do not rely solely on subjective screenshot comparisons or claims that the implementation looks close.
- Preserve the original visual dimensions of controls where practical. Distinguish visible button surfaces from interactive hit areas.
- Preserve natural text wrapping and content-driven responsive layouts. Absence of horizontal overflow alone does not establish responsive correctness.
- Keep Manrope as the approved font alternative. Do not introduce unlicensed fonts.
- Retrieve only the necessary Figma nodes and reuse existing verified measurements and assets.
- Responsive layout decisions must be based on viewport dimensions, container dimensions, and available content space.
- Do not introduce input-modality-dependent changes to layout, dimensions, spacing, or alignment.
- Preserve normal hover, focus, and keyboard interaction states.
- Accessibility enhancements must not compromise Figma fidelity or introduce unnecessary visual differences.
- When verifying visual changes, ensure equivalent layout geometry across fine and coarse pointer modes at the same viewport dimensions and application state.

## Development and Quality Checks

Use Node.js 24 and install from the npm lockfile with `npm ci`.

- `npm run dev` starts Vite and JSON Server together.
- `npm run build` creates the standalone `dist/` output.
- `npm run preview` serves the production build locally.
- `npm run lint` runs ESLint.
- `npm run format:check` checks Prettier formatting.
- `npm run format` applies formatting.
- `npm run typecheck` runs TypeScript without emitting files.
- `npm test` runs Vitest once.
- `npm run test:watch` runs Vitest in watch mode.

GitHub Actions runs lint, formatting, type checking, Vitest, the production build, and Chromium end-to-end tests on pushes to `main` and pull requests targeting `main`.

## Coding and Testing

- Use TypeScript, React function components, CSS Modules, and shared CSS design tokens.
- Use Context and useReducer for shared bundle state and local state for appropriate UI concerns.
- Follow Prettier with two-space indentation, single quotes, trailing commas, and no semicolons.
- Use PascalCase for component files such as `ProductCard.tsx` and pair them with `ProductCard.module.css`.
- Keep prices in integer cents and separate recurring charges from one-time totals.
- Preserve the approved quantity, variant, subscription, shipping, and required-hub rules unless explicitly instructed otherwise.
- Colocate tests as `*.test.ts` or `*.test.tsx`.
- Use Vitest for catalog and reducer behavior and React Testing Library for interactions through accessible roles and names.
- Cover changed behavior, especially variant independence, quantity limits, and builder-to-review synchronization.
- CI has no numeric coverage threshold.

## Execution Workflow

- Follow the existing global Smart Delegation policy.
- Keep changes focused on the explicitly requested task.
- For incremental visual refinements, modify one requested component or visual concern at a time.
- Preserve unrelated working functionality and previously approved corrections.
- Do not perform unrelated cleanup or redesign.
- Reuse verified findings and avoid redundant exploration and testing.
- Report actual changes, verification results, remaining differences, and any deviations from the requested scope.
- Wait for owner review before proceeding to another task.

## Git and Pull Requests

- Start every implementation task on `main` and synchronize it with `origin/main` using a fast-forward-only pull.
- Create a descriptive `feature/`, `fix/`, or `chore/` branch before editing files.
- Implement and verify the requested changes, then present the work and verification results for owner review.
- After the owner approves the implementation, autonomously commit and push the task branch and open a ready-for-review pull request targeting `main`.
- Use imperative commit subjects with the existing `feat:`, `fix:`, or `chore:` prefixes.
- Describe the implementation, verification results, and relevant limitations in the pull request. Link relevant references when available and include screenshots for visual changes.
- Monitor GitHub Actions for the pull request and report the results.
- The owner performs final GitHub review and merges pull requests. Never merge a pull request or push directly to `main`.
- After the owner merges, synchronize local `main` with a fast-forward-only pull. Verify the task branch is fully merged before safely deleting its local and remote branches.
- Force pushes and destructive Git operations require explicit owner approval.
- Creating remote repositories or deploying requires explicit owner approval.
- Check the 1440 px desktop and 390 px mobile references when making relevant visual changes.
- Check the 928 px and 320 px layouts when changing responsive styles.
