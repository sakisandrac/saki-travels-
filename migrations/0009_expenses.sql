CREATE TABLE expenses (
 trip_id TEXT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
 id TEXT NOT NULL,
 destination_id TEXT REFERENCES destinations(id),
 expense_date TEXT NOT NULL,
 currency TEXT NOT NULL CHECK(length(currency)=3),
 amount_minor INTEGER NOT NULL CHECK(amount_minor BETWEEN 1 AND 1000000000000),
 payload TEXT NOT NULL CHECK(json_valid(payload)),
 version INTEGER NOT NULL DEFAULT 1 CHECK(version>=1),
 created_by TEXT NOT NULL REFERENCES users(id),
 updated_by TEXT NOT NULL REFERENCES users(id),
 updated_at TEXT NOT NULL,
 deleted_at TEXT,
 PRIMARY KEY(trip_id,id)
);
CREATE INDEX expenses_trip_date ON expenses(trip_id,deleted_at,expense_date);
