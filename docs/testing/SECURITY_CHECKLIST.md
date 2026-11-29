# Security verification checklist

## Locally inspected

- [x] API uses Helmet, a configured CORS origin, request size limits, API/auth rate limits, and no-store API responses.
- [x] Stripe webhook route receives a raw JSON body before normal JSON middleware.
- [x] Backend authentication verifies bearer tokens with Supabase Auth and loads the server-side profile role.
- [x] Administrator routes apply authentication and `authorize('admin')` middleware.
- [x] Registration schema is strict and does not accept a client role.
- [x] Design and cart schemas are strict; server recalculates pricing and verifies design ownership/version.
- [x] Artwork and production previews use private storage with signed URLs; production bucket paths are attempt-scoped.
- [x] Production source resolution rejects remote URLs, path traversal and unapproved asset ownership; renderer fails on unsupported objects.
- [x] `.gitignore` excludes `.env` and preserves `.env.example`; no credentials were copied into audit output.
- [x] Frontend source/build scan found no service-role, Stripe secret, webhook-secret or live-secret key patterns.
- [ ] Inspect the ignored `frontend/.env` value for `SUPABASE_SERVICE_ROLE_KEY`. The variable name is present there; its value was deliberately not read. Remove it from the frontend environment and rotate it if it is a real key.
- [x] Read-only SQL integrity verification added at `database/verification/integration_checks.sql`.

## Not verified without dedicated integration configuration

- [ ] Live RLS policy behavior, service-role boundaries and storage policies.
- [ ] JWT expiry/refresh rotation and cross-customer object access against Supabase.
- [ ] Webhook signature, duplicate/out-of-order delivery, Stripe idempotency and invoice transaction behavior.
- [ ] Unsafe SVG and malicious upload behavior against the actual upload provider/storage setup.
- [ ] SQL migration function grants and trigger behavior on the deployed Supabase schema.
- [ ] Dependency vulnerabilities in development dependencies; production dependency audits only were run.
