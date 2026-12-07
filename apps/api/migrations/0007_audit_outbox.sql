CREATE TABLE audit_export_enabled (
  id INTEGER PRIMARY KEY CHECK (id = 1)
);

CREATE TABLE audit_outbox (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  artifact_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  visibility TEXT NOT NULL,
  event_time_ms INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  retry_at INTEGER NOT NULL DEFAULT 0
);

CREATE TRIGGER audit_artifact_insert AFTER INSERT ON artifacts
WHEN EXISTS (SELECT 1 FROM audit_export_enabled WHERE id = 1)
BEGIN
  INSERT INTO audit_outbox (artifact_id, event_type, size_bytes, visibility, event_time_ms)
  VALUES (NEW.id, 'upload', NEW.size_bytes, NEW.visibility, unixepoch() * 1000);
END;

CREATE TRIGGER audit_artifact_delete AFTER DELETE ON artifacts
WHEN EXISTS (SELECT 1 FROM audit_export_enabled WHERE id = 1)
BEGIN
  INSERT INTO audit_outbox (artifact_id, event_type, size_bytes, visibility, event_time_ms)
  VALUES (OLD.id, 'delete', OLD.size_bytes, OLD.visibility, unixepoch() * 1000);
END;
