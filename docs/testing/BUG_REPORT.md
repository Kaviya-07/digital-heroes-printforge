# Step 26 bug report

## High: current source cannot reproduce the reported editor request rejection

- **Module:** Artwork editor save and add-to-cart API contracts.
- **Reproduction:** The currently checked-in `ArtworkEditorPage` posts `widthMm`, `heightMm`, `editorJson`, `productConfiguration`, and `artworkIds` to `/designs/:id/versions`; it posts product/material/dimension/quantity/options plus `designVersionId` to `/cart/items`.
- **Expected:** Both requests pass their strict Zod schemas.
- **Observed:** Static inspection shows those exact payloads are accepted by `createVersionSchema` and `addCartItemSchema`; the older error lists extra fields (`bleedMm`, `safeMarginMm`, `printDpi`, `artworkUploadIds`) that the current page does not send. This points to a stale/different deployed frontend or API URL, or another caller.
- **Fix:** Added `designCartContract.test.js` to pin the current frontend/backend contract without disabling validation.
- **Status:** Local contract covered. Still requires verifying the deployed `VITE_API_URL`, frontend build, and backend version where the original error occurs.

## Medium: design and cart database failures are not locally reproducible

- **Module:** `create_customer_design_version` RPC and cart persistence.
- **Reproduction:** Requires a customer, active product, database schema at migrations 001–024 as applicable, and valid storage state.
- **Observed:** Unit/API checks cannot verify Supabase RPC availability or row-level data. The repository maps known missing-function and business-rule errors, but unknown database failures return a generic 500.
- **Status:** Blocked pending dedicated test database configuration. Do not interpret a local schema pass as proof that the deployed database has migration 009 or the later migrations applied.

## Medium: database health route referenced an unmigrated table

- **Module:** `GET /api/health/database`.
- **Reproduction:** The route selected `connection_test`, but no repository migration creates that table.
- **Root cause:** Health probe depended on a development-only table absent from the schema history and also expected a `message` column.
- **Fix:** Probe `products.id` with a bounded `LIMIT 1`; the health response no longer assumes any row exists. A Supertest case verifies the selected table using a mocked Supabase client.
- **Status:** Fixed and regression-tested without connecting to Supabase.

## Medium: lint baseline is not clean

- **Module:** Existing frontend pages/components.
- **Observed:** Final ESLint run reports 32 errors and 6 warnings. Most errors are `react-hooks/set-state-in-effect` from existing loading/data effects; other errors include ref access during render, an empty catch block and `Date.now()` during render.
- **Fix:** Corrected the Step 25 admin production details page effect; targeted ESLint for that page and the new component test passes.
- **Status:** Remaining repository-wide lint defects need targeted fixes. No broad lint-rule suppression was added.

## Low: production frontend bundle is large

- **Module:** Frontend production build.
- **Observed:** Vite reports the main JavaScript chunk at approximately 1.65 MB before gzip (about 464 KB gzip), over its 500 KB advisory threshold.
- **Status:** Build succeeds. Code splitting is a performance follow-up, not treated as a build failure.
