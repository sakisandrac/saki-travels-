# Production build verification

After changing Vite build variables, trigger a fresh production build from main. Redeploying an existing Worker version does not rebuild frontend assets.

Verify ACCESS_TEAM_DOMAIN and ACCESS_AUD runtime configuration, DB and DOCUMENTS bindings, and authenticated /api/me before entering private data. Test with fictional records first. Verify unauthorized access is denied.
