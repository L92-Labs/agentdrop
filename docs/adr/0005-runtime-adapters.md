# ADR-0005 — Runtime adapters and visibility policy

Date 2026-12-06 · Status accepted (phase 1) · Supersedes the "Cloudflare-only"
rule in ADR-0001 and ADR-0003

The Docker Node.js version and warning policy were updated in [ADR-0008](0008-node-24-runtime.md).

## Context

Operators asked for three things. They want to run agentdrop in Docker, on
GCP (GCS, BigQuery, optionally behind IAP), and on AWS, alongside Cloudflare.
They also want to tune behavior first with environment variables, and later in
a settings screen. The Worker already binds D1 and R2 directly, so the core
code and the Cloudflare bindings were tied together.

## Decision

1. **Ports, not bindings.** The core (`src/app.ts`, `src/lib/*`, routes) uses
   two interfaces from `src/ports.ts`: `SqlDatabase` (D1-style prepared
   statements, batches run in a transaction) and `ObjectStore` (put, get, head,
   delete, multipart). D1 and R2 satisfy them structurally, and
   `src/cloudflare-bindings.ts` checks that at compile time.
2. **One adapter per runtime.** Workers use D1 and R2. The Docker runtime
   (`src/node/`) uses `node:sqlite` and a disk object store. GCP (GCS storage,
   IAP-verified identity, BigQuery audit sink) and AWS (S3 storage) are planned
   as more adapters. They are not in this change.
3. **No vendor SDKs.** Vendor APIs are called with `fetch` and WebCrypto. The
   dependency guard (`.github/scripts/no-vendor-sdks.sh`) keeps rejecting SDK
   packages.
4. **Same migrations.** Both runtimes apply the files in `apps/api/migrations`.
   The Node runner records them in `schema_migrations`, one transaction per file.
5. **Env vars first, settings later.** Every setting is an environment variable
   that works on every runtime. A later settings screen may store overrides in
   the metadata database. The env value stays the baseline, and an override
   may only narrow it, never widen it.
6. **Visibility policy.** `DEFAULT_VISIBILITY` (default `public`) and
   `ALLOWED_VISIBILITIES` (default all three) decide what an upload gets.
   Failing closed applies here too. An explicit visibility the instance does
   not allow is rejected with `403 visibility_not_allowed`. It is never
   silently changed to another value. An invalid default uses the most private allowed value. An allow-list with
   no recognized values blocks uploads.
7. **One test suite, two runtimes.** The Workers integration suite runs under
   Miniflare. `pnpm test:node` runs the same scenarios on Node, through a
   `cloudflare:test` shim that supplies the same `TEST_VARS`.

## Consequences

- The Docker runtime runs one process with one SQLite file. Rate limits and
  writes are single-writer, so run one replica. Horizontal scale needs a
  Postgres or similar adapter, which needs its own ADR.
- `node:sqlite` is still marked experimental in Node 22. The image starts
  Node with `--disable-warning=ExperimentalWarning` so that warning doesn't
  fill the logs. Node 22 is pinned in the Dockerfile.
- Cloud SDKs stay out, which means each new provider needs its own signing
  code (for example SigV4 for S3, or service-account JWTs for GCS). That is more
  code to own, and it is covered by tests against local emulators
  (fake-gcs-server, MinIO) before it ships.
- Expired files are removed by the Worker's cron trigger, or by a timer in the
  Docker runtime (`CLEANUP_INTERVAL_MINUTES`).

## Phases

1. Ports, Docker/Node runtime, visibility policy, parity tests (this ADR).
2. GCS object store and IAP-verified identity, tested against fake-gcs-server.
3. BigQuery audit sink (uploads and deletes), tested against a stub endpoint.
4. S3-compatible object store via SigV4, tested against MinIO.
5. Settings screen: per-instance overrides in the database, with env as the
   baseline (a new ADR when this starts).
