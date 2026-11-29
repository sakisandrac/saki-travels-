# Launch acceptance (not yet executed)
Follow PRODUCTION_CHECKLIST.md before enabling live mode. Use fictional records until every security gate passes.

- [ ] CI tests, TypeScript build, local D1 migrations pass.
- [ ] Incognito root and API protected on every production hostname; previews contain no production data.
- [ ] Approved email OTP works; unapproved email denied; direct API without JWT denied.
- [ ] Admin/editor/viewer and unrelated account tested; cross-trip read/write and document access denied.
- [ ] Create trip, destinations, day, linked place, booking, checklist, expense, PDF and PNG; reload and verify persistence.
- [ ] Verify Tokyo local day and overnight booking dates.
- [ ] Install on iPhone home screen, download fictional trip and individual documents, enable trust, airplane mode, force close, reopen, view booking and PDF, check item, add expense.
- [ ] Reconnect, verify account, sync checklist and expenses; retry without duplicates; verify second device sees changes.
- [ ] Clear local data with pending edits must refuse; after sync must remove downloads. Test account switch and expired trust.
- [ ] Test map/search offline and provider failure; verify manual address fallback.
- [ ] Verify storage quota and backup important tickets in Files/Wallet.

Known limitations: no app-level encryption, remote revocation unavailable offline, no automatic expense sync, no full offline itinerary editing, no real-device test yet. Do not mark launch complete until checks are actually executed.
