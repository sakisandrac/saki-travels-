CREATE TABLE checklist_items (
  trip_id TEXT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('packing','tasks')),
  name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 150),
  category TEXT NOT NULL CHECK(length(trim(category)) BETWEEN 1 AND 80),
  owner TEXT NOT NULL CHECK(owner IN ('Me','Partner','Child','Shared')),
  quantity INTEGER NOT NULL CHECK(quantity BETWEEN 1 AND 999),
  location TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '' CHECK(length(notes)<=2000),
  done INTEGER NOT NULL DEFAULT 0 CHECK(done IN (0,1)),
  version INTEGER NOT NULL DEFAULT 1 CHECK(version>=1),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  deleted_at TEXT,
  PRIMARY KEY(trip_id,id)
);
