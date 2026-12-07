import type { SqlDatabase } from "../ports";

interface AuditRow {
  id: number;
  artifact_id: string;
  event_type: string;
  size_bytes: number;
  visibility: string;
  event_time_ms: number;
  attempts: number;
}

async function metadataToken(): Promise<string> {
  const response = await fetch("http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token", {
    headers: { "Metadata-Flavor": "Google" },
    redirect: "error",
    signal: AbortSignal.timeout(5_000),
  });
  if (!response.ok || response.headers.get("Metadata-Flavor") !== "Google") {
    throw new Error("BigQuery workload token unavailable");
  }
  const result = await response.json() as { access_token?: unknown };
  if (typeof result.access_token !== "string" || !result.access_token) {
    throw new Error("BigQuery workload token missing");
  }
  return result.access_token;
}

export function configureAuditExporter(vars: Record<string, string | undefined>, db: SqlDatabase) {
  const config = [vars.BIGQUERY_PROJECT, vars.BIGQUERY_DATASET, vars.BIGQUERY_TABLE];
  if (config.every((value) => value === undefined)) return null;
  if (!config.every((value) => value && /^[A-Za-z0-9_-]+$/.test(value))) {
    throw new Error("Set BIGQUERY_PROJECT, BIGQUERY_DATASET and BIGQUERY_TABLE together");
  }
  const [project, dataset, table] = config;
  const url = `https://bigquery.googleapis.com/bigquery/v2/projects/${project}/datasets/${dataset}/tables/${table}/insertAll`;
  let active: Promise<void> | undefined;
  return function drain() {
    if (active) return active;
    active = (async () => {
      const now = Date.now();
      const { results: rows = [] } = await db.prepare(
        "SELECT id, artifact_id, event_type, size_bytes, visibility, event_time_ms, attempts FROM audit_outbox " +
        "WHERE retry_at <= ? ORDER BY id LIMIT 100",
      ).bind(now).all<AuditRow>();
      if (!rows.length) return;
      const failed = new Set<number>();
      try {
        const token = await metadataToken();
        const response = await fetch(url, {
          method: "POST",
          headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
          redirect: "error",
          signal: AbortSignal.timeout(10_000),
          body: JSON.stringify({
            skipInvalidRows: true,
            rows: rows.map(({ id, attempts: _attempts, ...event }) => ({
              insertId: event.event_type + ":" + event.artifact_id + ":" + id,
              json: event,
            })),
          }),
        });
        if (!response.ok) {
          await response.body?.cancel();
          throw new Error("BigQuery returned " + response.status);
        }
        const result = await response.json() as { insertErrors?: { index: number }[] };
        for (const { index } of result.insertErrors ?? []) {
          if (!Number.isInteger(index) || index < 0 || index >= rows.length) {
            throw new Error("BigQuery returned an invalid row index");
          }
          failed.add(index);
        }
      } catch {
        rows.forEach((_, index) => failed.add(index));
      }
      await db.batch(rows.map((row, index) => failed.has(index)
        ? db.prepare("UPDATE audit_outbox SET attempts = attempts + 1, retry_at = ? WHERE id = ?")
          .bind(now + 30_000 * 2 ** Math.min(row.attempts, 7), row.id)
        : db.prepare("DELETE FROM audit_outbox WHERE id = ?").bind(row.id)));
      if (failed.size) throw new Error("BigQuery could not accept " + failed.size + " audit rows; queued for retry");
    })().finally(() => { active = undefined; });
    return active;
  };
}
