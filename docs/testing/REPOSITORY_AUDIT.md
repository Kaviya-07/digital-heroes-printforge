# Repository audit: Step 26

## Scope and confidence

Inspected root/frontend/backend package manifests and lockfiles, environment configuration by variable name only, Vite and Express configuration, routes, auth/role middleware, Zod validators, pricing, design/cart/proof/variable-data/production services, migrations 001–024, storage references, error handling, admin navigation and build/test configuration. The local `.env` values were not read or printed. The deployed Supabase schema and provider settings were not queried. Findings below separate source-level evidence from items requiring a dedicated integration environment.

## Package and build configuration

- Root package has Playwright and `test:e2e`; backend has Vitest, Supertest, `test`, API start/dev and `worker:production`; frontend has Vite, ESLint, Vitest, React Testing Library and jsdom.
- Added backend Vitest config and real unit/API assertions. Replaced the repository's zero-byte `auth.test.js` and `pricing.test.js` with assertions and added design/cart and production utility tests.
- Added frontend Vitest config/component assertion and Playwright responsive public-shell test. The browser server overrides Supabase/API settings with isolated dummy values and a closed local API port. It does not read the application's `.env` values or call project services.
- `npm audit` reported zero vulnerabilities across backend and frontend dependencies during this run. No automatic dependency remediation was applied.
- `npm run build` passes. Main JS chunk is about 1.65 MB raw / 464 KB gzip and triggers Vite's advisory warning.

## Environment configuration

- Backend `.env` contains the required generic Supabase and Stripe configuration keys; values were not inspected. No dedicated `PRINTFORGE_TEST_*` database credentials were configured.
- Frontend `.env` lacks the `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` variable names required by `frontend/src/services/supabase.js`; using that file alone makes the frontend client throw at module initialization. Added `frontend/.env.example`; the ignored `.env` was left untouched.
- The ignored frontend `.env` also contains a variable named `SUPABASE_SERVICE_ROLE_KEY`. Vite does not expose non-`VITE_` variables by default and a scan of frontend source/build found no server-secret patterns, but the value was not inspected. Verify it is a placeholder; if it is a real service key, remove it from the frontend environment and rotate it.
- API, Stripe and mail provider values are not echoed into test reports. A configured `VITE_API_URL` is present, but its destination was not disclosed or contacted during this audit.

## API, authentication, and request contracts

- Express applies Helmet, configured-origin CORS, JSON/form size limits, API/auth rate limits, no-store API responses, standard error middleware and raw-body handling for Stripe webhooks.
- Bearer authentication calls Supabase Auth `getUser`, obtains role from `profiles`, and admin routers apply `authorize('admin')`. Registration input is strict and only forwards full name to Auth metadata; role is not client-controlled by this route.
- Editor design-version and cart payloads emitted by the current checked-in page match their strict validators. Contract tests cover them. The earlier reported unknown extra keys are not emitted by this source; deployed frontend `VITE_API_URL`/API version still needs checking at the site where the failure occurred.
- Public root, health and unknown-route responses are covered with Supertest. Authenticated authorization and ownership checks were inspected, not live-tested against Supabase.
- Static migration review found `/api/health/database` querying an unmigrated `connection_test` table. Replaced it with a bounded `products.id` probe and added a mocked-client Supertest regression case.

## Database and workflow

- The repository has migrations 001–024. Migration 024 is the new Step 25 migration and remains unapplied by this audit.
- Database functions and constraints encode payment, order stage, proof approval, CSV and production-file rules. `database/verification/integration_checks.sql` contains read-only integrity and RLS inventory queries; it was not executed because no dedicated test DB is configured and no local PostgreSQL client is installed.
- Invoices and order completion checks exist in source/migrations. The backend contains no Resend/email delivery service despite the dependency and notification/email-log schema; delivery is not verified or claimed as implemented.
- Admin Reports, Archive and Settings routes, public About/Contact/Privacy/Terms pages, password recovery/reset and auth callback routes currently render a generic placeholder page. They are incomplete features, not broken imports.

## Storage, production and error handling

- Storage references use private buckets and signed downloads in source. Actual bucket privacy/RLS cannot be confirmed without querying the project.
- Step 25 worker, asset resolver, renderer, PNG/PDF/ZIP generation, attempt-scoped paths, source checksums and completion gates are present. Renderer smoke passed. No production job or file was created in a live database.
- Error middleware masks 5xx details for clients and logs method/path/status/error name only. Design repository logs database code/message/details/hint server-side before returning generic 500; confirm deployment log access is restricted.
- No hardcoded service-role/Stripe/mail secret patterns were found in frontend source or build. Local `.env` files are Git-ignored.

## Route and UI coverage gaps

- `AppRoutes.jsx` imports and builds successfully; administrator and customer route guards are present. Playwright checks only public home shell rendering at five viewport sizes; this is not full application responsive or accessibility certification.
- Sidebar placeholder routes listed above remain incomplete. Most product, cart, checkout, editor, proofs, variable-data and production workflows require Supabase data and were not exercised end to end.
- Current repository test counts are in `TEST_RESULTS.md`; they cover pure pricing/auth validation, API smoke endpoints, request contract validation, production utilities, a not-found component and the public browser shell.
