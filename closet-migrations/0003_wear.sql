CREATE TABLE closet_wear (id TEXT PRIMARY KEY, owner_email TEXT NOT NULL, day TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('planned','worn')), name TEXT NOT NULL, pieces TEXT NOT NULL, outfit_id TEXT);
CREATE INDEX closet_wear_owner_day ON closet_wear(owner_email,day);
