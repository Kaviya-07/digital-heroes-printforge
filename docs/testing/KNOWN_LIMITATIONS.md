# Step 26 known limitations

- The repository has no dedicated Supabase test project configuration. Database writes, live ownership/RLS checks and SQL execution were not performed.
- Frontend `.env` lacks the `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` names required by the checked-in Supabase client. The ignored file also has a `SUPABASE_SERVICE_ROLE_KEY` variable name; verify its value locally without sharing it, and rotate if real.
- Stripe test credentials/webhook forwarding and email test-provider credentials are not configured for this audit; payment and notification tests are blocked.
- Existing frontend ESLint configuration reports 32 errors and 6 warnings. This is not a clean release lint result; issues are listed in `BUG_REPORT.md`.
- Current editor/cart request schemas align with the checked-in page, but the reported extra payload keys do not match it. The deployed frontend API URL/version must be confirmed to close that incident.
- Public auth recovery, About, Contact, Privacy, Terms, admin Reports, Archive, and Settings routes still render placeholder pages. They are not silently treated as implemented.
- Step 25 renderer does not produce vector, PDF/X, certified CMYK or laser-cut files; it supports a subset of Fabric artwork and raster input formats only.
- Admin-uploaded proof previews are source-version bound but are not pixel-compared against a generated preview.
- Frontend build emits a JavaScript chunk-size warning; build succeeds.
