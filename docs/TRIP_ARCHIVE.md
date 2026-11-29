# Reversible trip removal

Archive uses existing deleted_at fields, not SQL DELETE. Archiving a trip hides its destinations through the parent scope; restoring it preserves individually archived destinations. Bookings, documents, lists and itinerary records remain attached. Only admins may archive or restore. Version checks reject stale writes. Destination restoration requires dates within the current trip.

Before release: test admin archive/restore, editor/viewer denial, unrelated account denial, stale version conflict, destination restoration after trip date edits, preserved bookings/documents/lists/places, last-trip removal, and offline cached copies. Offline downloads are not remotely revoked; pending edits may fail until restoration. Selective duplication and moving records between trips are follow-up work. No permanent purge is exposed.
