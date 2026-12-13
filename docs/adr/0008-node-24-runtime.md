# ADR-0008 — Node.js 24 runtime

Date 2026-12-13 · Status accepted

## Decision

Use Node.js 24 LTS for local development, CI, and the Docker build and runtime.
Compile the standalone server bundle and check its types against Node.js 24.
Start the server with warnings enabled because the current Node.js 24 release
loads `node:sqlite` without an experimental warning.

## Consequences

Update standalone hosts to Node.js 24 before deploying a rebuilt bundle.
Container users receive Node.js 24 with the new image. The runtime continues to
open the SQLite database and object storage from the configured data directory.
