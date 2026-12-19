-- Pin the earliest identity once. Never promote a successor on account deletion.
CREATE TABLE first_admin (
  singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
  account_id TEXT NOT NULL
);
INSERT INTO first_admin (singleton, account_id)
SELECT 1, id FROM accounts WHERE access_sub IS NOT NULL
ORDER BY created_at, id LIMIT 1;

CREATE TRIGGER record_first_admin AFTER INSERT ON accounts
WHEN NEW.access_sub IS NOT NULL AND NOT EXISTS (SELECT 1 FROM first_admin)
BEGIN
  INSERT INTO first_admin (singleton, account_id) VALUES (1, NEW.id);
END;

ALTER TABLE accounts ADD COLUMN quota_bytes INTEGER CHECK (quota_bytes > 0);
ALTER TABLE accounts ADD COLUMN quota_artifacts INTEGER CHECK (quota_artifacts > 0);
