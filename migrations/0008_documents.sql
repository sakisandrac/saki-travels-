CREATE TABLE documents (
 trip_id TEXT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
 id TEXT NOT NULL,
 booking_id TEXT,
 name TEXT NOT NULL,
 mime_type TEXT NOT NULL CHECK(mime_type IN ('application/pdf','image/jpeg','image/png')),
 size INTEGER NOT NULL CHECK(size BETWEEN 1 AND 5242880),
 created_at TEXT NOT NULL,
 created_by TEXT NOT NULL REFERENCES users(id),
 PRIMARY KEY(trip_id,id),
 FOREIGN KEY(trip_id,booking_id) REFERENCES bookings(trip_id,id)
);
