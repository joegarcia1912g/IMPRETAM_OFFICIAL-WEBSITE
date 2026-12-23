CREATE TABLE panel_team (
  email TEXT PRIMARY KEY COLLATE NOCASE, role TEXT NOT NULL, enabled INTEGER NOT NULL, updated INTEGER NOT NULL
) STRICT;
CREATE TABLE panel_events (
  id INTEGER PRIMARY KEY, actor TEXT NOT NULL, operation TEXT NOT NULL, target TEXT NOT NULL, created INTEGER NOT NULL
) STRICT;
CREATE TABLE site_edits (
  id INTEGER PRIMARY KEY, config TEXT NOT NULL, actor TEXT NOT NULL, created INTEGER NOT NULL,
  published INTEGER NOT NULL CHECK(published IN (0,1))
) STRICT;
CREATE TABLE site_hits (
  day TEXT NOT NULL, type TEXT NOT NULL, target TEXT NOT NULL, total INTEGER NOT NULL,
  PRIMARY KEY(day, type, target)
) STRICT;
CREATE TABLE trade_requests (
  account TEXT PRIMARY KEY, created INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'pending', note TEXT NOT NULL DEFAULT ''
) STRICT;
CREATE TABLE trade_prices (
  account TEXT NOT NULL, sku TEXT NOT NULL, cents INTEGER NOT NULL CHECK(cents>0),
  PRIMARY KEY(account,sku)
) STRICT;
CREATE TABLE campaigns (
  id TEXT PRIMARY KEY, audience TEXT NOT NULL, subject TEXT NOT NULL, message TEXT NOT NULL,
  created INTEGER NOT NULL, sent INTEGER NOT NULL DEFAULT 0
) STRICT;
CREATE TABLE campaign_deliveries (
  campaign TEXT NOT NULL, recipient TEXT NOT NULL, delivered INTEGER NOT NULL, PRIMARY KEY(campaign,recipient)
) STRICT;
CREATE TABLE mail_preferences (
  token TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE, stopped INTEGER
) STRICT;
CREATE INDEX event_dates ON panel_events(created);
CREATE INDEX site_versions ON site_edits(published,id);
