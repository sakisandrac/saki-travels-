CREATE TABLE finance_auth (
 owner_subject TEXT PRIMARY KEY,
 salt TEXT NOT NULL,
 pin_hash TEXT NOT NULL,
 failed_attempts INTEGER NOT NULL DEFAULT 0,
 locked_until INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE finance_sessions (
 token_hash TEXT PRIMARY KEY,
 owner_subject TEXT NOT NULL,
 expires_at INTEGER NOT NULL
);
CREATE INDEX finance_sessions_owner ON finance_sessions(owner_subject);
