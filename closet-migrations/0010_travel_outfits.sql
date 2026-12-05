CREATE TABLE IF NOT EXISTS closet_trip_outfits (id TEXT PRIMARY KEY, owner_email TEXT NOT NULL, trip_id TEXT NOT NULL, name TEXT NOT NULL DEFAULT '', details TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS closet_trip_outfits_owner_trip ON closet_trip_outfits(owner_email,trip_id);
