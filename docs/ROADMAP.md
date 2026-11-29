# Roadmap
1. Documentation and owner review (this PR).
2. Minimal React/TypeScript/Vite scaffold, Wrangler static assets, lint/typecheck/test/build, placeholder deployment. No real trip data.
3. Kawaii design tokens, responsive navigation, reusable components, homepage and destination mock screens, PWA manifest.
4. Verify Cloudflare Access on all URLs, provision D1 and R2 as needed, migrations and role middleware. Verify free-tier/billing and deployment settings with owner.
5. Offline vertical slice: IndexedDB, service worker, snapshot/change/mutation sync, conflicts and status. Test one checklist end-to-end before expanding.
6. Core features in small PRs: trips/destinations, itinerary/places, bookings, packing/tasks, documents.
7. Expenses, currency, countdown/today view.
8. Mobile/foldable/desktop, real iOS offline, authorization and timezone tests; populate real data only after security verification; invite family.
Each PR branches from reviewed main and remains unmerged until owner review. Prefer working vertical slices over large speculative frameworks. Vitest, React Testing Library, Workers integration and Playwright introduced as needed. Record test results and limitations in PRs.

## Location roadmap
- Daily itinerary includes a collapsible saved-place list and direct add-to-selected-day action; create missing day automatically. Map view should toggle scheduled and other saved places.
- Saved places with English/local addresses, coordinates and navigation links; link activities to saved places.
- Place search/autocomplete and interactive destination/day maps; evaluate provider terms and costs before choosing.

## Backlog (deferred by owner)
- In-app PDF/image viewer with zoom and offline preview; native download/open remains v1.
- Visual polish: destination photography, homepage styling, consistent cards and responsive aesthetic refinement after functional work.
- AI-assisted booking screenshot/PDF import: extract fields into editable booking draft, require review before saving, optionally attach original. Manual entry remains v1; no email or airline integrations.
- Dedicated shopping wishlist; saved shops and place notes remain available. No Shopping destination tab in v1.
- Dedicated show-taxi-driver interface. Local-language addresses remain in scope.
- Create, edit and save reusable custom packing templates. Built-in templates and individual item editing remain available.

## Checklist persistence slice
- First: versioned checklist schema and authenticated member-scoped read API.
- Next: authorized version-checked writes, idempotency, bootstrap and offline reconciliation. The current UI remains demo-only until these and Access verification are complete.

## Streamlined v1 delivery
- Place search, interactive maps, one reusable booking interface, private documents, simple expenses/currency, homepage, verified production authentication and migrations, essential offline/PWA and end-to-end polish.
- Bring production setup forward before private data entry; use email allowlist and simple membership setup. Defer advanced invitations, live collaboration, route optimization, push notifications and advanced expense splitting.

## Essential offline UX (required for v1)
- Shared connectivity hook and offline banner; distinguish offline from provider/server failure, with retry controls.
- Maps: explicit offline fallback to cached saved addresses; retry tiles when connected. Place search: explain internet requirement and retain manual entry.
- Display cached itinerary/bookings/lists only when actually downloaded; show connection-required empty state otherwise. Pending edits and sync status must be truthful. Do not claim external navigation works offline unless downloaded separately.
