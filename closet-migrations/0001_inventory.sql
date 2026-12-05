CREATE TABLE closet_items (
  id TEXT PRIMARY KEY,
  owner_email TEXT NOT NULL,
  name TEXT NOT NULL CHECK(length(trim(name)) > 0),
  category TEXT NOT NULL CHECK(length(trim(category)) > 0),
  subcategory TEXT,
  brand TEXT,
  size TEXT,
  size_system TEXT,
  fit TEXT,
  colors TEXT NOT NULL DEFAULT '[]',
  primary_color TEXT,
  seasons TEXT NOT NULL DEFAULT '[]',
  occasions TEXT NOT NULL DEFAULT '[]',
  aesthetics TEXT NOT NULL DEFAULT '[]',
  tags TEXT NOT NULL DEFAULT '[]',
  material TEXT,
  pattern TEXT,
  storage_location TEXT,
  purchase_price_minor INTEGER CHECK(purchase_price_minor >= 0),
  currency TEXT,
  purchase_date TEXT,
  store TEXT,
  product_url TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'owned' CHECK(status IN ('owned','wishlist','stored','selling','sold','donated')),
  favorite INTEGER NOT NULL DEFAULT 0 CHECK(favorite IN (0,1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(owner_email,id)
);
CREATE INDEX closet_items_owner_category ON closet_items(owner_email,category);
CREATE TABLE closet_images (
  id TEXT PRIMARY KEY,
  owner_email TEXT NOT NULL,
  item_id TEXT NOT NULL,
  object_key TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('primary','cutout','original','additional')),
  source TEXT NOT NULL CHECK(source IN ('photo','cutout','ai_reconstruction','product')),
  FOREIGN KEY(owner_email,item_id) REFERENCES closet_items(owner_email,id) ON DELETE CASCADE
);
CREATE INDEX closet_images_item ON closet_images(owner_email,item_id);
