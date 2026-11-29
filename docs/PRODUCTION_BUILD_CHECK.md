# Production build verification

After changing Vite build variables, trigger a fresh production build from main. Redeploying an existing Worker version does not rebuild frontend assets.

Verify ACCESS_TEAM_DOMAIN and ACCESS_AUD runtime configuration, DB and DOCUMENTS bindings, and authenticated /api/me before entering private data. Test with fictional records first. Verify unauthorized access is denied.

## Workers Builds commands

Production build: `npm run build`.
Production deploy: `npx wrangler deploy --config wrangler.production.jsonc`.
Preview deploy: `npx wrangler preview` (no production storage bindings).
Verify DB and DOCUMENTS appear under production bindings after a fresh build.
