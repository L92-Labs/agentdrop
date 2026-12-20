ALTER TABLE artifacts ADD COLUMN tags TEXT NOT NULL DEFAULT '[]';
ALTER TABLE artifacts ADD COLUMN retention_deadline INTEGER;
ALTER TABLE multipart_uploads ADD COLUMN tags TEXT NOT NULL DEFAULT '[]';
ALTER TABLE multipart_uploads ADD COLUMN retention_cap REAL;
