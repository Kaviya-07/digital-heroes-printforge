# Step 25: Production file generation

## What is implemented

- A separate Node.js worker claims production jobs through database leases, heartbeats, attempt IDs and fencing tokens. Set worker concurrency to 1 by default; the renderer is CPU and memory intensive.
- Approved Fabric design JSON is validated and rendered with Fabric.js and native Canvas, then resized and tagged at the design version's requested print DPI. PNG is the source raster. PDF output places that raster on a physical-size page with TrimBox and BleedBox. It is not vector artwork, PDF/X, or a CMYK-certified press file.
- Variable data is fitted into supported text placeholders and rendered one row at a time. One failed row fails the batch; the worker does not silently skip or substitute values. The ZIP contains the generated files and a manifest without CSV field contents.
- Generated files are uploaded to the private `production-files` bucket using job and attempt scoped paths. SHA-256, output dimensions, DPI, bleed and source checksum are registered in `production_files`.
- Preflight fails closed for changed source assets, unsupported objects, unavailable fonts, external URLs, insufficient bleed, and insufficient placed-image resolution.
- Admins can request cancellation during processing. The worker stops at a safe checkpoint. Retries create a new job with a new attempt and immutable file path.

## Apply the migration

Apply `database/migrations/024_production_engine.sql` after migration 023 using the project's normal reviewed migration process. In Supabase Dashboard, open the intended project's **SQL Editor**, create a new query, paste the full migration file, review it, and run it during the approved migration window. This repository change does not apply a migration to a remote database. The migration updates production job functions, binds proofs/jobs to design source snapshots, protects referenced design versions and adds worker row-result storage. Existing jobs that were marked processing before lease support are marked failed so an administrator can retry them after deployment.

Ensure the private Supabase Storage buckets `customer-artwork`, `order-proofs`, and `production-files` exist and are not public. The service role needs access to them. Configure the worker's fonts: Windows uses installed Windows font files; Linux deployments need the supported families and `fontconfig` (`fc-match`).

## Run on Windows PowerShell

Configure the backend `.env` with the existing Supabase server credentials and worker options. Keep the worker disabled in API processes. In a separate PowerShell window:

```powershell
cd D:\digital-heroes-printforge\backend
$env:PRODUCTION_WORKER_ENABLED = "true"
npm run worker:production
```

For a persistent worker service, run this command under the deployment's normal process supervisor and configure shutdown to deliver SIGINT or SIGTERM. Do not run a second worker by copying the production environment with the same worker identity assumptions; independent processes receive distinct identities and claim separate leases.

Key settings are in `backend/.env.example`: concurrency (1–4), lease (30–900 seconds), heartbeat (5–300 seconds), maximum attempts (1–10), render pixel limit (100,000–40,000,000) and maximum variable batch archive bytes. Keep `PRODUCTION_WORKER_ENABLED=false` for the API server.

The worker needs writable temporary disk at `PRODUCTION_TEMP_DIR`, enough memory for at least one complete output raster plus Fabric/Sharp native buffers, and native Canvas and Sharp binaries compatible with its Node.js runtime and OS. Keep concurrency low and reduce `PRODUCTION_MAX_RENDER_PIXELS` for smaller machines. Windows font files come from the installed OS; Linux needs matching licensed fonts plus fontconfig. Stripe configuration remains `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`; use test credentials locally and do not send real customer notifications during development.

## Current rendering limits

- Supported raster assets are PNG and JPEG. PDF, SVG and AI uploads are rejected for production until a separately sandboxed converter is added.
- Positive bleed requires editor artwork whose canvas includes the bleed and whose art extends through it. Uploaded flat raster artwork with bleed is rejected because the system cannot verify bleed content.
- Fabric text, basic shapes, paths, groups and embedded raster images are supported subject to preflight. Filters, pattern fills, remote images, and image placeholders are not.
- Only PDF and PNG output formats are generated. No laser/cut path output is produced.
- Admin proof images remain uploaded proof previews. The stored proof is bound to the exact saved design version and source hashes, while this step does not compare proof-image pixels to a worker render. Admins must ensure the uploaded proof preview depicts that saved version before publication.

## Step 27 integration notes

Order completion remains gated by completed production jobs and registered production files. This worker does not mark orders complete. Step 27 should send its existing completion notification only after the order completion transition succeeds, preserve failed/cancelled production states, and include secure, short-lived file links rather than public storage URLs. It should verify Stripe webhook configuration separately; local build/render checks do not validate external payment or email delivery.
