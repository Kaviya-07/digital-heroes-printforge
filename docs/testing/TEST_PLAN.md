# PrintForge test plan (Step 26)

## Scope and environment

Local repository checks only. Unit tests use Vitest. The backend Supertest smoke test exercises public in-process routes and does not write to Supabase. The frontend component test uses jsdom. Playwright tests use the public application shell at desktop, laptop, tablet, mobile and small-mobile viewports. Supabase, Stripe, Resend and customer/admin credentials are not used by these tests.

Never point integration tests at production. Database writes, payment flows, customer email, private storage, authenticated roles and production file registration require a dedicated test project and explicitly named test accounts. Use Stripe test mode only. Use `database/verification/integration_checks.sql` read-only against the intended test project.

## Test cases

| ID | Module | Preconditions | Steps | Expected result |
|---|---|---|---|---|
| API-001 | Express root and health | Backend environment configured | Supertest GET `/` and `/api/health` | 200 JSON health responses; no database writes |
| API-002 | Error middleware | Backend environment configured | Supertest GET unknown API path | 404 standard error response |
| API-003 | Database health query | Supabase client mocked | Supertest GET `/api/health/database` | Probes a table present in migrations; no real DB access |
| AUTH-001 | Auth schemas | None | Parse valid/invalid registration, login and refresh payloads | Valid data normalized; weak/extra fields rejected |
| AUTH-002 | Role middleware | None | Pass admin and customer identities to `authorize('admin')` | Admin continues; customer receives 403 |
| PRICE-001 | Pricing calculator | None | Fixed, area and perimeter pricing with material/options | Decimal unit/subtotal/tax values match expected values |
| PRICE-002 | Discounts/minimum | None | Quantity tier and minimum order fixture | Highest active eligible discount and minimum adjustment applied |
| DESIGN-001 | Design/cart Zod contract | None | Parse frontend-equivalent saved version and cart bodies | Current payload accepted; unrelated fields remain rejected |
| PROD-001 | Print dimensions | None | Calculate 210×150 mm, 3 mm bleed, 300 DPI | 216×156 mm, 2551×1843 px |
| PROD-002 | Source checksum/path | None | Reorder JSON keys and try path traversal | Stable checksum; traversal rejected |
| PROD-003 | Renderer smoke | Native Canvas/Sharp/Fabric installed | Render non-sensitive sample to PNG and PDF | Valid PNG dimensions and PDF signature |
| UI-001 | Not found component | jsdom | Render with a memory router | Recovery link points to `/` |
| E2E-001 | Public shell responsiveness | Chromium installed; frontend env configured | Open `/` at five viewports | App shell renders without horizontal overflow |
| DB-001 | Database integrity | Dedicated test Supabase project; read-only role | Run verification SQL | Queries return integrity findings without mutation |

Authenticated end-to-end and provider cases are intentionally separate from these local checks and remain blocked until a dedicated test project and credentials are explicitly configured.
