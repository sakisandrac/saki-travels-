CREATE TABLE closet_outfits (id TEXT PRIMARY KEY, owner_email TEXT NOT NULL, name TEXT NOT NULL, details TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX closet_outfits_owner ON closet_outfits(owner_email,updated_at);
