ALTER TABLE closet_items ADD COLUMN person TEXT NOT NULL DEFAULT 'Saki' CHECK (person IN ('Saki','Noah'));
CREATE INDEX IF NOT EXISTS closet_items_person_idx ON closet_items(owner_email,person);
