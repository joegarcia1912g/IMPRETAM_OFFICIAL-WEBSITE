CREATE TABLE product_categories (
  id TEXT PRIMARY KEY NOT NULL,
  label TEXT NOT NULL COLLATE NOCASE UNIQUE,
  position INTEGER NOT NULL DEFAULT 0,
  visible INTEGER NOT NULL CHECK (visible IN (0,1))
);
INSERT INTO product_categories VALUES
  ('filamentos','Filamentos',10,1),
  ('repuestos','Refacciones y accesorios',20,1),
  ('creaciones','Creaciones',30,1);

CREATE TABLE product_assets (
  id TEXT PRIMARY KEY NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('photo','design')),
  digest TEXT NOT NULL UNIQUE,
  filename TEXT NOT NULL,
  mime TEXT NOT NULL,
  body BLOB NOT NULL,
  created_at INTEGER NOT NULL
);

-- Only changed or new products need a record. Public defaults stay in source.
CREATE TABLE product_items (
  sku TEXT PRIMARY KEY NOT NULL,
  category TEXT NOT NULL REFERENCES product_categories(id),
  details TEXT NOT NULL CHECK (json_valid(details)),
  cost_cents INTEGER CHECK(cost_cents >= 0),
  stock INTEGER CHECK(stock >= 0),
  low_stock INTEGER NOT NULL DEFAULT 0 CHECK(low_stock >= 0),
  asset_id TEXT REFERENCES product_assets(id),
  version INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX product_items_category ON product_items(category);

CREATE TABLE product_movements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sku TEXT NOT NULL,
  reference TEXT NOT NULL,
  direction INTEGER NOT NULL CHECK(direction IN (-1,0,1)),
  quantity INTEGER NOT NULL,
  actor TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE (sku, reference, direction)
);
CREATE INDEX product_movements_sku ON product_movements(sku,id);

CREATE TABLE product_alerts (
  sku TEXT NOT NULL,
  email TEXT NOT NULL COLLATE NOCASE,
  consent_at INTEGER NOT NULL,
  notified_at INTEGER,
  PRIMARY KEY(sku,email)
);
