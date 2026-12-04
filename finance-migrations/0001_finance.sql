-- Separate D1 database only. Never apply to travel DB.
CREATE TABLE bill_templates (
 id TEXT PRIMARY KEY, owner_subject TEXT NOT NULL, name TEXT NOT NULL,
 amount_cents INTEGER CHECK(amount_cents >= 0), variable_amount INTEGER NOT NULL DEFAULT 0 CHECK(variable_amount IN (0,1)),
 person TEXT NOT NULL DEFAULT '', autopay INTEGER NOT NULL DEFAULT 0 CHECK(autopay IN (0,1)),
 notes TEXT NOT NULL DEFAULT '', recurrence TEXT NOT NULL DEFAULT 'monthly',
 schedule_json TEXT NOT NULL DEFAULT '{}', installment_total INTEGER CHECK(installment_total > 0),
 archived INTEGER NOT NULL DEFAULT 0 CHECK(archived IN (0,1)),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE bills (
 id TEXT PRIMARY KEY, owner_subject TEXT NOT NULL, template_id TEXT REFERENCES bill_templates(id),
 occurrence_key TEXT, due_date TEXT NOT NULL, name TEXT NOT NULL,
 amount_cents INTEGER CHECK(amount_cents >= 0), person TEXT NOT NULL DEFAULT '',
 autopay INTEGER NOT NULL DEFAULT 0 CHECK(autopay IN (0,1)),
 paid INTEGER NOT NULL DEFAULT 0 CHECK(paid IN (0,1)),
 cleared INTEGER NOT NULL DEFAULT 0 CHECK(cleared IN (0,1)),
 notes TEXT NOT NULL DEFAULT '', installment_number REAL CHECK(installment_number >= 0),
 installment_total INTEGER CHECK(installment_total > 0),
 UNIQUE(owner_subject,template_id,occurrence_key)
);
CREATE INDEX bills_owner_date ON bills(owner_subject,due_date);
CREATE INDEX templates_owner ON bill_templates(owner_subject,archived);
