CREATE TABLE packing_bags (trip_id TEXT PRIMARY KEY REFERENCES trips(id) ON DELETE CASCADE, names TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1, old_name TEXT NOT NULL DEFAULT '', new_name TEXT NOT NULL DEFAULT '');
CREATE TRIGGER packing_bag_insert AFTER INSERT ON packing_bags WHEN NEW.old_name <> '' AND NEW.old_name <> NEW.new_name BEGIN
 UPDATE checklist_items SET location=COALESCE(NULLIF(NEW.new_name,''),'Not assigned'),version=version+1,mutation_id=NULL,mutation_subject=NULL,mutation_hash=NULL WHERE trip_id=NEW.trip_id AND kind='packing' AND deleted_at IS NULL AND location=NEW.old_name;
END;
CREATE TRIGGER packing_bag_update AFTER UPDATE ON packing_bags WHEN NEW.old_name <> '' AND NEW.old_name <> NEW.new_name BEGIN
 UPDATE checklist_items SET location=COALESCE(NULLIF(NEW.new_name,''),'Not assigned'),version=version+1,mutation_id=NULL,mutation_subject=NULL,mutation_hash=NULL WHERE trip_id=NEW.trip_id AND kind='packing' AND deleted_at IS NULL AND location=NEW.old_name;
END;
