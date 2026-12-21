CREATE TABLE office_history (
  area TEXT NOT NULL,
  name TEXT NOT NULL,
  revision INTEGER NOT NULL,
  value INTEGER NOT NULL,
  actor TEXT NOT NULL,
  updated INTEGER NOT NULL,
  PRIMARY KEY(area,name,revision)
) STRICT;
