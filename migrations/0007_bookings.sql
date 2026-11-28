CREATE TABLE bookings (
 trip_id TEXT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
 id TEXT NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('flight','hotel','transport','reservation')),
 start_date TEXT NOT NULL,
 payload TEXT NOT NULL CHECK(json_valid(payload)),
 version INTEGER NOT NULL DEFAULT 1 CHECK(version>=1),
 created_by TEXT NOT NULL REFERENCES users(id),
 updated_by TEXT NOT NULL REFERENCES users(id),
 updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 deleted_at TEXT,
 PRIMARY KEY(trip_id,id)
);
CREATE INDEX bookings_trip_date ON bookings(trip_id,deleted_at,start_date);
