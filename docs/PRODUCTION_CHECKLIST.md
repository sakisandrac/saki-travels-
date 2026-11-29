# Production launch gate
Keep VITE_LIVE_TRIPS unset until Access verified. Owner must configure Cloudflare; this PR does not change account settings.
1. Verify supported hostname protection in Cloudflare Access. Use email OTP allowlist, no bypass. If workers.dev cannot be protected, use a protected custom domain and disable alternate routes. Keep preview builds demo-only.
2. Set runtime ACCESS_TEAM_DOMAIN and ACCESS_AUD. Test approved/unapproved emails and unauthenticated root/API across all hostnames.
3. Run npm run db:migrate:remote from authenticated Wrangler checkout; confirm migrations 0001–0009. Production build npm run build, deploy npx wrangler deploy --config wrangler.production.jsonc.
4. Provision private R2 saki-travels-documents, no public access. Add DOCUMENTS binding to production config only after provisioning. Verify upload/download with fictional data.
5. Optional Geoapify server secret GEOAPIFY_API_KEY and separate origin-restricted VITE_GEOAPIFY_MAP_KEY build variable. Verify provider terms/quota.
6. Enable VITE_LIVE_TRIPS=true for production build only, rebuild. Verify /api/me, create fictional trip, test CRUD and access from two accounts. No real data until checks pass.
7. Family: allow email in Access, have person sign in once to register account, then trip admin opens Family access and adds registered email as editor/viewer. No automatic invitations, role changes or removal UI; administrator must manage revocation via Access and database. Never share credentials.
8. Verify offline behavior before travel. Do not store passport scans/payment cards.
