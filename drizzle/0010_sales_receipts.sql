CREATE TABLE sales_receipts (
  order_id TEXT PRIMARY KEY REFERENCES sales_orders(id),
  version INTEGER NOT NULL CHECK(version > 0),
  extension TEXT NOT NULL CHECK(extension IN ('pdf','png','jpg')),
  body BLOB NOT NULL CHECK(length(body) BETWEEN 1 AND 5000000),
  actor TEXT NOT NULL,
  uploaded INTEGER NOT NULL
) STRICT;
