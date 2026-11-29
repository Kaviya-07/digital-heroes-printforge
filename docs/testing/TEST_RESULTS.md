# Step 26 test results

Environment: Windows local workspace, Node.js 22.16.0. No database integration, Stripe operation, email delivery, authenticated browser session, or production file registration was attempted.

## Execution evidence

| Check | Result | Evidence |
|---|---|---|
| Backend Vitest | Passed, 14 tests across 5 files | `cd backend; npm test` |
| Frontend Vitest | Passed, 1 test | `cd frontend; npm test` |
| Backend syntax | Passed | `node --check` over backend `src/**/*.js` |
| Frontend production build | Passed with chunk warning | `cd frontend; npm run build` |
| Frontend lint | Failed | `cd frontend; npm run lint`; 32 errors and 6 warnings remain across existing modules, including React Hooks rules, ref access, `Date.now()` during render, and an empty catch block. The Step 25 admin details page and new test pass targeted ESLint. |
| Production renderer smoke | Passed | Non-sensitive rectangle rendered to 300×300 PNG and valid raster PDF |
| Backend production dependency audit | Passed | `npm audit --omit=dev --json`; 0 reported vulnerabilities |
| Frontend production dependency audit | Passed | `npm audit --omit=dev --json`; 0 reported vulnerabilities |
| Playwright | Passed, 5 tests | `npm run test:e2e`; Chromium public-shell checks at the 5 specified viewport sizes. Used the existing local Vite server; no authenticated routes or database writes. |
| Supabase checks | Blocked | No dedicated integration test project configured; migration 024 not applied |
| Stripe/email tests | Blocked | No test-provider credentials or webhook forwarding configured |

Final automated test counts: **20 passed, 0 failed, 0 skipped** (14 backend unit/API, 1 frontend component, 5 browser viewport checks). Database and provider integration checks are separately **blocked**, not counted as executed tests. The local Step 25 renderer smoke passed for a non-sensitive sample PNG and raster PDF.
