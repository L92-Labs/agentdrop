/**
 * Node entry point for the Docker image. Bundled by `scripts/build-node.mjs`
 * into dist/server.mjs, with the migrations copied next to it.
 *
 * Environment:
 *   PORT                      listen port (default 8787)
 *   HOST                      listen address (default 0.0.0.0)
 *   DATA_DIR                  database and objects (default /data)
 *   MIGRATIONS_DIR            default: migrations/ next to this file
 *   CLEANUP_INTERVAL_MINUTES  how often expired artifacts are removed (default 60)
 * Every other variable is the same configuration the Worker reads (see README).
 */
import { serve } from "@hono/node-server";
import { fileURLToPath, URL } from "node:url";
import { app } from "../app";
import { cleanupExpired } from "../lifecycle";
import { createNodeRuntime } from "./runtime";

const DEFAULT_PORT = 8787;
const DEFAULT_CLEANUP_MINUTES = 60;

function log(level: "info" | "error", message: string, fields: Record<string, unknown> = {}): void {
  const line = JSON.stringify({ level, ts: Date.now(), message, ...fields });
  if (level === "error") console.error(line);
  else console.log(line);
}

function positiveNumber(raw: string | undefined, fallback: number): number {
  const n = Number(raw);
  return raw && Number.isFinite(n) && n > 0 ? n : fallback;
}

export function startServer(vars: Record<string, string | undefined>) {
  const runtime = createNodeRuntime({
    dataDir: vars.DATA_DIR || "/data",
    migrationsDir: vars.MIGRATIONS_DIR || fileURLToPath(new URL("./migrations", import.meta.url)),
    vars,
  });

  const port = positiveNumber(vars.PORT, DEFAULT_PORT);
  const hostname = vars.HOST || "0.0.0.0";
  const server = serve(
    { fetch: (request: Request) => app.fetch(request, runtime.env), port, hostname, overrideGlobalObjects: false },
    (info) => log("info", "listening", { port: info.port, hostname }),
  );

  const intervalMs = positiveNumber(vars.CLEANUP_INTERVAL_MINUTES, DEFAULT_CLEANUP_MINUTES) * 60_000;
  const timer = setInterval(() => {
    cleanupExpired(runtime.env)
      .then((result) => log("info", "cleanup", { deleted: result.deleted }))
      .catch((error: unknown) => log("error", "cleanup_failed", { error: String(error) }));
  }, intervalMs);

  const exportAudit = () => runtime.drainAudit?.()
    .catch((error: unknown) => log("error", "audit_export_failed", { error: String(error) }));
  const auditTimer = runtime.drainAudit ? setInterval(exportAudit, 30_000) : undefined;
  void exportAudit();

  const stop = () => {
    clearInterval(timer);
    clearInterval(auditTimer);
    server.close(() => {
      Promise.resolve(exportAudit()).finally(() => {
        runtime.close();
        process.exit(0);
      });
    });
  };
  process.once("SIGTERM", stop);
  process.once("SIGINT", stop);

  return { server, runtime, stop };
}

startServer(process.env);
