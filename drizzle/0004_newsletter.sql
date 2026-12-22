CREATE TABLE newsletter (
  email TEXT PRIMARY KEY COLLATE NOCASE,
  consent_at INTEGER NOT NULL,
  consent_version TEXT NOT NULL
) STRICT;
