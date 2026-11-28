CREATE TABLE itinerary_days (
 id TEXT PRIMARY KEY NOT NULL,
 destination_id TEXT NOT NULL REFERENCES destinations(id) ON DELETE CASCADE,
 date TEXT NOT NULL,
 title TEXT NOT NULL DEFAULT '',
 notes TEXT NOT NULL DEFAULT '',
 version INTEGER NOT NULL DEFAULT 1 CHECK(version>=1),
 UNIQUE(destination_id,date),
 UNIQUE(destination_id,id)
);
CREATE TABLE activities (
 id TEXT PRIMARY KEY NOT NULL,
 destination_id TEXT NOT NULL REFERENCES destinations(id) ON DELETE CASCADE,
 itinerary_day_id TEXT,
 title TEXT NOT NULL CHECK(length(trim(title)) BETWEEN 1 AND 150),
 start_time TEXT,
 end_time TEXT,
 address TEXT NOT NULL DEFAULT '',
 estimated_cost_minor INTEGER CHECK(estimated_cost_minor>=0),
 currency TEXT NOT NULL CHECK(length(currency)=3),
 status TEXT NOT NULL DEFAULT 'planned' CHECK(status IN ('planned','completed','skipped')),
 sort_order INTEGER NOT NULL DEFAULT 0,
 notes TEXT NOT NULL DEFAULT '',
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 created_by TEXT NOT NULL REFERENCES users(id),
 updated_by TEXT NOT NULL REFERENCES users(id),
 version INTEGER NOT NULL DEFAULT 1 CHECK(version>=1),
 deleted_at TEXT,
 FOREIGN KEY(destination_id,itinerary_day_id) REFERENCES itinerary_days(destination_id,id),
 CHECK(end_time IS NULL OR (start_time IS NOT NULL AND end_time>=start_time))
);
CREATE INDEX activities_destination_idx ON activities(destination_id,deleted_at,itinerary_day_id,sort_order);
