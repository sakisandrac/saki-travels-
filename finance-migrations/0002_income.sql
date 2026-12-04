CREATE TABLE IF NOT EXISTS income_templates (
 id TEXT PRIMARY KEY, owner_subject TEXT NOT NULL, name TEXT NOT NULL,
 expected_cents INTEGER CHECK(expected_cents>=0), person TEXT NOT NULL DEFAULT '',
 notes TEXT NOT NULL DEFAULT '', start_month TEXT NOT NULL, day INTEGER NOT NULL CHECK(day BETWEEN 1 AND 31),
 second_day INTEGER CHECK(second_day>day AND second_day<=31), archived INTEGER NOT NULL DEFAULT 0 CHECK(archived IN (0,1))
);
CREATE TABLE IF NOT EXISTS income_entries (
 id TEXT PRIMARY KEY, owner_subject TEXT NOT NULL, template_id TEXT REFERENCES income_templates(id),
 occurrence_key TEXT, due_date TEXT NOT NULL, name TEXT NOT NULL, person TEXT NOT NULL DEFAULT '',
 expected_cents INTEGER CHECK(expected_cents>=0), actual_cents INTEGER CHECK(actual_cents>=0),
 received INTEGER NOT NULL DEFAULT 0 CHECK(received IN (0,1)), notes TEXT NOT NULL DEFAULT '',
 UNIQUE(owner_subject,template_id,occurrence_key)
);
CREATE INDEX IF NOT EXISTS income_owner_date ON income_entries(owner_subject,due_date);
CREATE INDEX IF NOT EXISTS income_templates_owner ON income_templates(owner_subject,archived);
