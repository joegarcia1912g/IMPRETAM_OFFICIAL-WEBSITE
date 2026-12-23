CREATE TABLE sales_coupons (
  code TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('percent','amount','shipping','3x2')),
  value INTEGER NOT NULL CHECK(value >= 0),
  starts TEXT NOT NULL,
  ends TEXT NOT NULL,
  minimum_cents INTEGER NOT NULL CHECK(minimum_cents >= 0),
  max_uses INTEGER NOT NULL CHECK(max_uses >= 0),
  per_account INTEGER NOT NULL CHECK(per_account >= 0),
  skus TEXT NOT NULL CHECK(json_valid(skus)),
  first_only INTEGER NOT NULL,
  allow_wholesale INTEGER NOT NULL,
  published INTEGER NOT NULL,
  enabled INTEGER NOT NULL,
  actor TEXT NOT NULL,
  updated INTEGER NOT NULL,
  version INTEGER NOT NULL DEFAULT 1
) STRICT;

CREATE TABLE sales_orders (
  id TEXT PRIMARY KEY,
  account TEXT NOT NULL,
  ticket TEXT NOT NULL,
  origin TEXT NOT NULL CHECK(origin IN ('web','manual','whatsapp')),
  created INTEGER NOT NULL,
  updated INTEGER NOT NULL,
  state TEXT NOT NULL CHECK(state IN ('pending','paid','ready','sent','done','cancelled','refunded')),
  mode TEXT NOT NULL CHECK(mode IN ('recoger','envio','digital')),
  details TEXT NOT NULL CHECK(json_valid(details)),
  subtotal_cents INTEGER NOT NULL CHECK(subtotal_cents > 0),
  ship_cents INTEGER NOT NULL CHECK(ship_cents >= 0),
  discount_cents INTEGER NOT NULL CHECK(discount_cents >= 0),
  total_cents INTEGER NOT NULL CHECK(total_cents >= 0 AND total_cents = subtotal_cents + ship_cents - discount_cents),
  coupon TEXT REFERENCES sales_coupons(code),
  coupon_version INTEGER,
  carrier TEXT NOT NULL DEFAULT '',
  tracking TEXT NOT NULL DEFAULT '',
  paid_at INTEGER NOT NULL DEFAULT 0,
  version INTEGER NOT NULL DEFAULT 1,
  UNIQUE(account,ticket)
) STRICT;
CREATE INDEX sales_by_account ON sales_orders(account, created DESC);
CREATE INDEX sales_by_created ON sales_orders(created DESC);
CREATE INDEX sales_by_coupon ON sales_orders(coupon,account,state);
CREATE INDEX sales_by_payment ON sales_orders(paid_at, state);

CREATE TABLE sales_lines (
  order_id TEXT NOT NULL REFERENCES sales_orders(id),
  sku TEXT NOT NULL,
  name TEXT NOT NULL,
  qty INTEGER NOT NULL CHECK(qty > 0),
  digital INTEGER NOT NULL,
  unit_cents INTEGER NOT NULL CHECK(unit_cents > 0),
  cost_cents INTEGER,
  net_cents INTEGER NOT NULL CHECK(net_cents >= 0 AND net_cents <= qty * unit_cents),
  PRIMARY KEY (order_id,sku)
) STRICT;

CREATE TABLE sales_events (
  order_id TEXT NOT NULL REFERENCES sales_orders(id),
  version INTEGER NOT NULL,
  created INTEGER NOT NULL,
  actor TEXT NOT NULL,
  state TEXT NOT NULL,
  note TEXT NOT NULL,
  PRIMARY KEY(order_id,version)
) STRICT;

CREATE TABLE sales_drafts (
  account TEXT PRIMARY KEY,
  updated INTEGER NOT NULL,
  items TEXT NOT NULL CHECK(json_valid(items)),
  total_cents INTEGER NOT NULL
) STRICT;
CREATE INDEX sales_draft_time ON sales_drafts(updated DESC);

-- Recheck the reservation while the same transaction holds the stock lock.
CREATE TRIGGER sales_coupon_guard BEFORE INSERT ON sales_orders WHEN NEW.coupon IS NOT NULL
BEGIN
  SELECT RAISE(ABORT,'sales_coupon_conflict') WHERE NOT EXISTS (
    SELECT 1 FROM sales_coupons c
    WHERE c.code = NEW.coupon AND c.version = NEW.coupon_version AND c.enabled = 1
      AND (c.max_uses = 0 OR c.max_uses > (
        SELECT count(*) FROM sales_orders WHERE coupon = c.code AND state NOT IN ('cancelled','refunded')
      ))
      AND (c.per_account = 0 OR c.per_account > (
        SELECT count(*) FROM sales_orders WHERE coupon = c.code AND account = NEW.account AND state NOT IN ('cancelled','refunded')
      ))
      AND (c.first_only = 0 OR NOT EXISTS (
        SELECT 1 FROM sales_orders WHERE account = NEW.account AND state NOT IN ('cancelled','refunded')
      ))
  );
END;
