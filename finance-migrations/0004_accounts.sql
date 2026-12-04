CREATE TABLE IF NOT EXISTS finance_accounts (
 id TEXT PRIMARY KEY, owner_subject TEXT NOT NULL, name TEXT NOT NULL,
 balance_cents INTEGER NOT NULL, included INTEGER NOT NULL DEFAULT 1 CHECK(included IN (0,1)),
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS finance_account_assignments (
 owner_subject TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('bill','income','bill-template','income-template')),
 target_id TEXT NOT NULL, account_id TEXT REFERENCES finance_accounts(id),
 PRIMARY KEY(owner_subject,kind,target_id)
);
