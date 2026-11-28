# D1 setup
Production database: saki-travels-db. Binding: DB.
The default wrangler.jsonc deliberately has no database binding. Branch previews must continue using that default configuration and npx wrangler preview. Production uses wrangler.production.jsonc, which binds the real database and disables version preview URLs for that deployment. Keep the two configurations aligned when changing shared settings.
## Deployment
After merging, set the Cloudflare production deploy command to npx wrangler deploy --config wrangler.production.jsonc. Keep both build commands npm run build and the branch deploy command unchanged. Never use the production config for remote branch previews. Verify bindings and alternate URLs in the dashboard.
## Migrations
With Node 22+ and npm install, run npm run test:d1 (isolated temporary local D1 smoke test), then npm run db:migrate:local for persistent local development. After reviewing the migration and authenticating Wrangler (npx wrangler login), run npm run db:migrate:remote once against the intended production database. No automatic remote migrations in CI. Alternatively use Cloudflare's D1 console to execute the reviewed migration only if you also reconcile Wrangler migration tracking; prefer Wrangler.
## Security
Verify Cloudflare Access on all reachable production hostnames before entering private data. Branch previews remain demo-only and have no DB binding. No user provisioning or membership bootstrap yet. Local D1 uses local storage, not remote mode. The smoke test verifies migration application and table existence, not full API integration.
