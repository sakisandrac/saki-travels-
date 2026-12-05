# My Library development plan

- [x] Create production D1 database and dashboard binding (owner confirmed).
- [x] Apply library migration and merge foundation (owner confirmed); runtime verification pending.
- [ ] Book CRUD, responsive grid/list, status, favorites, progress, filters and four centered tabs.
- [ ] Verify metadata provider terms and limits; Google Books, Open Library, AniList; manual entry and cover fallback.
- [ ] Universal AI import: versioned schema, built-in copyable prompt, paste/upload JSON, validation, repair prompt, preview, duplicate detection and safe merge; no paid AI API.
- [ ] Copy book context and export entire library for any AI; never invent personal ratings or overwrite without review.
- [ ] Custom ratings, tags, diary, quotes, characters, series and volume tracking.
- [ ] Statistics, backups, secure offline access (opt-in), responsive polish and regression tests.
- [ ] Review and import previous book discussions.

Owner-only access using verified Cloudflare identity; separate LIBRARY_DB. Apply only library-migrations/0001_library.sql to planner-library-db, never travel or finance databases. Book CRUD and bookshelf added in phase 2; deployment verification pending. AI import is not implemented yet.
