ALTER TABLE income_templates ADD COLUMN interval_days INTEGER CHECK(interval_days IN (7,14));
ALTER TABLE income_templates ADD COLUMN anchor_date TEXT;
