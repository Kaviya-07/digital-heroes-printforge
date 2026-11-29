# Deploying the PrintForge API on Vercel

## Vercel project settings

- Set **Root Directory** to `backend`.
- Use the Node.js/Express framework detection. `backend/index.js` exports the Express app for Vercel; `src/server.js` remains the local long-running listener.
- No custom build command or `vercel.json` is needed for Vercel's Express adapter when the project root is `backend`.
- Use Node.js 20 or newer.

## Required environment variables

Set these in Vercel Project Settings > Environment Variables for every environment used (Preview and Production):

- `FRONTEND_URL`: the exact deployed frontend origin, including `https://`.
- `SUPABASE_URL`: Supabase project URL.
- `SUPABASE_SERVICE_ROLE_KEY`: server-only key; never add a `VITE_` prefix or place it in frontend configuration.
- `SUPABASE_ANON_KEY`: Supabase public/anon key used by server-side Auth clients.

Stripe routes additionally need `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`. `PORT` and `NODE_ENV` are managed/defaulted by the platform. Keep strict Zod environment validation enabled. A missing or invalid required key makes the module fail during cold start, before `/api/health` can run. The API logs invalid key names only; check Vercel Function Logs after a failed invocation.

## Stripe test payments

In the Stripe Dashboard, switch to test mode and create a webhook endpoint at `https://digital-heroes-printforge-backend.vercel.app/api/payments/webhook`. Subscribe it to exactly `checkout.session.completed`, `checkout.session.async_payment_succeeded`, and `checkout.session.expired`. Copy that endpoint's signing secret into the backend Vercel project's `STRIPE_WEBHOOK_SECRET`. Set a test-mode `sk_test_...` secret in `STRIPE_SECRET_KEY`; this application deliberately rejects live-mode keys and webhook events. Set `FRONTEND_URL` to `https://digital-heroes-printforge.vercel.app`. Keep both Stripe secrets backend-only, and redeploy after changing Vercel environment variables. The frontend project uses `VITE_API_URL=https://digital-heroes-printforge-backend.vercel.app/api`.

## Native rendering warning and worker

Canvas, Fabric and Archiver are production-worker dependencies in `production-worker/package.json`; they are absent from the API lockfile. The renderer imports Canvas, Fabric and Sharp only when rendering starts. The `canvas` install-script warning belongs to the worker dependency set and does not explain an API health failure by itself.

Deploy the worker separately on a long-running Node.js host with compatible native Canvas, Sharp and font dependencies. In the worker's project directory, install packages, build with `npm run build`, then run `npm start`. Provide the same required Supabase and frontend environment keys, plus `PRODUCTION_WORKER_ENABLED=true`. The repository convenience command `npm run worker:production` can run it from the backend project.

## Upload size limit

Vercel Functions currently limit request bodies to 4.5 MB by default. This API has memory-upload routes that accept up to 10 MB or 20 MB, so those larger uploads will be rejected at Vercel's request boundary before Express can handle them. Vercel documents a 20 MiB public beta that requires Fluid Compute, a Pro or Enterprise Performance memory setting, and `VERCEL_SUPPORT_LARGE_REQUEST_BODY=1`; it still does not cover every 20 MB multipart upload because multipart framing also uses the request limit. For larger artwork, use direct authenticated uploads to Supabase Storage (then send the upload ID to the API), or host the API on a service without this request-body ceiling. See [Vercel Function limits](https://vercel.com/docs/functions/limitations#request-body-size).

## Local verification

From `backend`, run `npm test` to exercise the API handler import, and `npm run start` to run the local listener. The local `.env` is loaded only in development; Vercel does not receive it automatically. The checked-in example is `backend/.env.example`.
