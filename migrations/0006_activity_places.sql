ALTER TABLE activities ADD COLUMN place_id TEXT REFERENCES saved_places(id);
CREATE INDEX activities_place_idx ON activities(destination_id,place_id);
CREATE TRIGGER activity_place_insert BEFORE INSERT ON activities WHEN NEW.place_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM saved_places WHERE id=NEW.place_id AND destination_id=NEW.destination_id) BEGIN SELECT RAISE(ABORT,'Place belongs to another destination'); END;
CREATE TRIGGER activity_place_update BEFORE UPDATE OF place_id,destination_id ON activities WHEN NEW.place_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM saved_places WHERE id=NEW.place_id AND destination_id=NEW.destination_id) BEGIN SELECT RAISE(ABORT,'Place belongs to another destination'); END;
