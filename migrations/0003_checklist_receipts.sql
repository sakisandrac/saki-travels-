CREATE TABLE checklist_receipts (
 trip_id TEXT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
 subject TEXT NOT NULL,
 mutation_id TEXT NOT NULL,
 payload_hash TEXT NOT NULL,
 version INTEGER NOT NULL,
 PRIMARY KEY(trip_id,subject,mutation_id)
);
ALTER TABLE checklist_items ADD COLUMN mutation_subject TEXT;
ALTER TABLE checklist_items ADD COLUMN mutation_id TEXT;
ALTER TABLE checklist_items ADD COLUMN mutation_hash TEXT;
CREATE TRIGGER checklist_insert_receipt AFTER INSERT ON checklist_items
WHEN NEW.mutation_id IS NOT NULL
BEGIN
 INSERT INTO checklist_receipts VALUES(NEW.trip_id,NEW.mutation_subject,NEW.mutation_id,NEW.mutation_hash,NEW.version);
END;
CREATE TRIGGER checklist_update_receipt AFTER UPDATE ON checklist_items
WHEN NEW.mutation_id IS NOT NULL AND NEW.version <> OLD.version
BEGIN
 INSERT INTO checklist_receipts VALUES(NEW.trip_id,NEW.mutation_subject,NEW.mutation_id,NEW.mutation_hash,NEW.version);
END;
