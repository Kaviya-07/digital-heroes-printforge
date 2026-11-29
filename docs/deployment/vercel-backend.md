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

## Native rendering warning and worker

Canvas, Fabric and Archiver are production-worker dependencies in `production-worker/package.json`; they are absent from the API lockfile. The renderer imports Canvas, Fabric and Sharp only when rendering starts. The `canvas` install-script warning belongs to the worker dependency set and does not explain an API health failure by itself.

Deploy the worker separately on a long-running Node.js host with compatible native Canvas, Sharp and font dependencies. In the worker's project directory, install packages, build with `npm run build`, then run `npm start`. Provide the same required Supabase and frontend environment keys, plus `PRODUCTION_WORKER_ENABLED=true`. The repository convenience command `npm run worker:production` can run it from the backend project.

## Local verification

From `backend`, run `npm test` to exercise the API handler import, and `npm run start` to run the local listener. The local `.env` is loaded only in development; Vercel does not receive it automatically. The checked-in example is `backend/.env.example`.
