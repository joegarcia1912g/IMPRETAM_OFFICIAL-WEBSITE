CREATE TABLE customers (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  password_hash TEXT,
  google_subject TEXT UNIQUE,
  verified_email INTEGER NOT NULL DEFAULT 0,
  favorites TEXT NOT NULL DEFAULT '[]',
  created INTEGER NOT NULL,
  updated INTEGER NOT NULL
) STRICT;

CREATE TABLE customer_sessions (
  token_hash TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  created INTEGER NOT NULL,
  expires INTEGER NOT NULL
) STRICT;
CREATE INDEX customer_session_owner ON customer_sessions(customer_id,created);
CREATE INDEX customer_session_expiry ON customer_sessions(expires);

CREATE TABLE customer_codes (
  challenge_hash TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  code_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires INTEGER NOT NULL
) STRICT;

CREATE TABLE customer_limits (
  key TEXT PRIMARY KEY,
  hits INTEGER NOT NULL,
  expires INTEGER NOT NULL
) STRICT;
CREATE INDEX customer_limit_expiry ON customer_limits(expires);

CREATE TABLE customer_addresses (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  cp TEXT NOT NULL,
  address TEXT NOT NULL,
  priority INTEGER NOT NULL
) STRICT;
CREATE INDEX customer_addresses_owner ON customer_addresses(customer_id,priority);

CREATE TABLE customer_designs (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  tool TEXT NOT NULL,
  digest TEXT NOT NULL,
  body BLOB NOT NULL CHECK(length(body) BETWEEN 17 AND 8000000),
  created INTEGER NOT NULL,
  UNIQUE(customer_id,digest)
) STRICT;
CREATE INDEX customer_designs_owner ON customer_designs(customer_id,created);
