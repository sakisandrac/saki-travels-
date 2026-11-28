# D1 foundation
This migration establishes users, trips, memberships, destinations and family profiles. No database is provisioned or bound by this PR; no production data is written. The frontend remains fictional. SQL is the canonical schema for now; defer Drizzle until query code needs it to avoid maintaining two schemas prematurely.
## Provisioning (after review)
Use a local authenticated Wrangler CLI or Cloudflare dashboard to create separate production and development databases. Example: npx wrangler d1 create saki-travels-db. Do not bind production data to branch previews. Record the returned database ID and add the DB binding in a follow-up reviewed PR; no placeholder IDs in deploy config.
Apply migrations locally first: npx wrangler d1 migrations apply DB --local (after binding exists). Apply remotely only to the intended database after review: npx wrangler d1 migrations apply DB --remote. Never run remote migrations automatically on branch previews.
## Tests
npm run test:db runs the actual SQL in in-memory SQLite using Node 22.13+ (node:sqlite). This is not a D1 runtime integration test. Verify migrations against local Wrangler D1 before remote application.
## Security and invariants
Access subject is unique; email is not a substitute for verified subject. No automatic membership grants. Family profiles may have no login; linked users must be members of the same trip. Membership deletion requires unlinking associated profiles first. Future API must enforce active trip membership, prevent removing the last admin, validate ISO dates/timezones/currency, update audit/version fields and enforce soft deletion. No user provisioning, API, sync or private data in this PR. Before real data, verify Access on all hostnames and preview isolation.
