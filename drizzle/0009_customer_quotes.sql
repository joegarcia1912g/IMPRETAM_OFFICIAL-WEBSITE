CREATE TABLE customer_quotes (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  summary TEXT NOT NULL,
  created INTEGER NOT NULL
) STRICT;
CREATE INDEX customer_quote_owner ON customer_quotes(customer_id,created);
