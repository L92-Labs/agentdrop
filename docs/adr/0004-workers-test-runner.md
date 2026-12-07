# ADR-0004 — Workers test runner

Date 2026-12-03 · Status accepted

## Context

The legacy Workers test pool requires Vitest 3, which pulls in an affected
Tinypool version. The Worker still needs integration tests against local D1 and
R2, with the existing coverage thresholds.

## Decision

Use Vitest 4 with Cloudflare’s Vitest plugin. Keep the runner configuration in
an ES module so it can load the plugin. Continue applying the real D1 migrations
in test setup. Use the plugin’s per-file storage isolation and run files
serially.

## Consequences

Each test file starts with its own storage and applies the migrations. This
adds startup time. The coverage thresholds and the production Worker
configuration stay the same.

[Cloudflare migration guide](https://developers.cloudflare.com/workers/testing/vitest-integration/migration-guides/migrate-to-vitest-plugin/)
