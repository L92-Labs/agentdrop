# AGENTS.md: agentdrop

Rules for humans and AI agents working in this repo. Read this file, `docs/PRD.md`
and `docs/adr/` before you make changes. Record decisions in a new ADR.

## What this is
Self-hosted artifact hosting for AI agents. The app in `apps/api` (Hono) runs on
two runtimes behind the same ports (`src/ports.ts`): a Cloudflare Worker with D1
and R2 (the reference deployment), and a Docker image with SQLite and disk, GCS, or S3
(`src/node/`). Plus a zero-dependency CLI (`packages/cli`). `apps/api` must stay
self-contained: the Deploy to Cloudflare button deploys that folder on its own.
The Docker runtime also supports Google IAP and BigQuery audit export (ADR-0006).

## Principles (non-negotiable)
- **KISS / DRY / SOLID.** Build no abstractions ahead of need. Give each module
  one responsibility. Prefer pure functions.
- **Runtime-agnostic core.** `src/app.ts` and `src/lib/*` depend only on the
  ports in `src/ports.ts`, never on a vendor binding or SDK. Each runtime
  supplies its own adapters (ADR-0005).
- **No vendor SDKs.** Call a vendor's HTTP API with `fetch` and WebCrypto. CI
  rejects SDK dependencies (`.github/scripts/no-vendor-sdks.sh`).
- **Fail closed.** Missing config disables a feature. It never opens one up
  (see ADR-0003).
- **No instance data in git.** No account IDs, hostnames, Access IDs or emails.
  These belong in `wrangler.*.local.jsonc` or in secrets.
- **Every change is a PR** with green CI. Never push directly to main.

## Layout
```
apps/api/src/app.ts        routes + middleware wiring (runtime-agnostic)
apps/api/src/index.ts      Cloudflare Worker entry (bindings → app)
apps/api/src/ports.ts      SqlDatabase and ObjectStore interfaces
apps/api/src/cloudflare-bindings.ts  compile-time check that D1/R2 satisfy the ports
apps/api/src/lifecycle.ts  expired-file cleanup (both runtimes)
apps/api/src/node/         Docker runtime: sqlite, disk object store, migrate, server
apps/api/src/brand.ts      white-label settings
apps/api/src/limits.ts     env-var limits + defaults (document new ones in README + wrangler.jsonc + package.json "cloudflare.bindings")
apps/api/src/routes/*      REST, MCP, viewer, dashboard, link, verify
apps/api/src/lib/*         access, device, upload, ui, skill, …
apps/api/migrations/       SQL schema, append-only (D1 and SQLite run the same files)
apps/api/wrangler.jsonc    generic deploy template (+ env.test for vitest)
apps/api/Dockerfile        Docker runtime; docker-compose.yml, docker.env.example beside it
packages/cli/              agentdrop CLI
docs/                      SELF_HOSTING, CUSTOMIZING, API, PRD, adr/
```

## Commands
```
mise install && pnpm install
cp apps/api/.dev.vars.example apps/api/.dev.vars
pnpm dev                 # :8787
pnpm typecheck && pnpm test:coverage && pnpm test:node && pnpm test:cli
pnpm run deploy          # migrate + deploy (WRANGLER_CONFIG=… for private configs)
pnpm build:node && DATA_DIR=./data pnpm start:node   # Docker runtime without Docker; or: docker build -f apps/api/Dockerfile .
```

## Agent rules
1. Read the PRD and the latest ADRs before you implement. Update the PRD when scope changes.
2. Write a new ADR (`docs/adr/NNNN-*.md`) for any non-trivial decision.
3. Add or adjust tests for every change in behavior. Coverage thresholds only go up.
4. Put schema changes in a new migration. Never edit an applied migration.
5. Use the structured logger (`src/logger.ts`) and include `requestId`.
6. Keep `docs/API.md` and `CHANGELOG.md` (Unreleased) current with every user-visible change.
