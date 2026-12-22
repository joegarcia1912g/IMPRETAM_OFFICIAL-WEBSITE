CREATE TABLE wholesale_lines (
  id INTEGER PRIMARY KEY,
  account TEXT NOT NULL,
  folio TEXT NOT NULL,
  sale_date TEXT NOT NULL,
  sku TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK(quantity > 0),
  net_cents INTEGER NOT NULL CHECK(net_cents > 0),
  recorded_at INTEGER NOT NULL,
  voided_at INTEGER
) STRICT;

CREATE UNIQUE INDEX wholesale_receipt_sku
  ON wholesale_lines(folio, sku) WHERE voided_at IS NULL;
CREATE INDEX wholesale_account_date ON wholesale_lines(account, sale_date);

CREATE TABLE wholesale_reviews (
  id INTEGER PRIMARY KEY,
  account TEXT NOT NULL,
  decision TEXT NOT NULL CHECK(decision IN ('approve', 'revoke')),
  reviewed_at INTEGER NOT NULL,
  expires_at INTEGER,
  CHECK((decision = 'approve' AND expires_at IS NOT NULL AND expires_at > reviewed_at)
      OR (decision = 'revoke' AND expires_at IS NULL))
) STRICT;

CREATE INDEX wholesale_account_review ON wholesale_reviews(account, id DESC);
