CREATE TABLE IF NOT EXISTS library_books (
  id TEXT PRIMARY KEY,
  owner_subject TEXT NOT NULL,
  title TEXT NOT NULL,
  author TEXT,
  format TEXT,
  status TEXT NOT NULL DEFAULT 'tbr' CHECK(status IN ('tbr','reading','finished','dnf','paused')),
  description TEXT,
  cover_url TEXT,
  isbn TEXT,
  series TEXT,
  volume TEXT,
  favorite INTEGER NOT NULL DEFAULT 0 CHECK(favorite IN (0,1)),
  rating REAL CHECK(rating BETWEEN 0 AND 5),
  review TEXT,
  progress_json TEXT,
  metadata_json TEXT,
  personal_json TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS library_books_owner_status ON library_books(owner_subject,status);
