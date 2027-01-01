# PRD — agentdrop

Source of truth for *what* we're building. Update this when scope changes; decisions go in `docs/adr/`.

## Vision

Private artifact hosting for coding agents: upload screenshots, HTML, video, Markdown, and binaries from a machine token; share unlisted / secret / password links without standing up a web app.

## Navigation

Use one language preference for every human-facing page, including validation, accessibility labels and confirmation messages. Keep user content and protocol fields intact. Keep Home, Artifacts and API in the same positions across public and signed-in pages. Put account and administration actions in Workspace. Give linked devices a dedicated page reachable from Workspace and the device count in Artifacts. Support ordinary links with JavaScript disabled.

## Agent handoff

Home explains the agent-to-human review loop in English, French and Traditional Chinese. People can copy the setup prompt directly or expand it to review the instructions. An agent discovers relevant tags before sending a file and returns its link and expiry in chat. People filter files by project, type or other dimensions. Administrators can curate tag values and decide whether lifetimes are defaults or hard limits. Existing files retain their original expiry.

## Problem

Agents produce files constantly (diffs as screenshots, HTML previews, logs, videos). Pasting into chat burns context; public pastebins are wrong for private work; S3/R2 DIY is too much friction per machine.

## Personas

1. **Human operator** — links machines via Cloudflare Access, reviews the dashboard, shares links with teammates or clients.
2. **Coding agent** — runs `agentdrop upload` / MCP with a device bearer token; must stay out of interactive login.

## Goals

- One bearer token per machine; claim to an Access account for private/secret/password and higher quotas.
- Fast path: CLI upload → viewer URL; Markdown with local images rewritten automatically.
- Share controls: public (unguessable id), secret (`?s=`), password gate, expiry.
- Preview self-contained HTML apps in isolated gallery cards and an interactive viewer.
- Interactive sample share on the home page to preview a file and simulate expiry without uploading anything.
- Cost control: per-file, per-owner and instance-wide caps set with env vars.

## Non-goals

- Next.js / public gallery / marketing site beyond server-rendered Worker HTML.
- Teams, folders, versioning, comments.
- Billing or paid plans (this is self-hosted; operators set limits with env vars).
- Arbitrary vanity domains per customer.
- Thumbnail CDN / transcoding.

## Modules / resources

- Cloudflare Worker (Hono) + D1 + R2 + Access + Turnstile (reference runtime)
- Docker runtime uses Node.js 24 with SQLite, local disk, and the shared app and migrations (ADR-0005, ADR-0008)
- Docker adapters: GCS and S3-compatible storage, IAP identity, and BigQuery audit export (ADR-0006)
- CLI (`packages/cli`) + hosted skill (`GET /skill.md`) + optional MCP (`POST /mcp`)

## Limits

All limits are optional Worker variables. The defaults and their meaning are
documented in `README.md#configure` and `apps/api/src/limits.ts`. There are no
paid plans. Admins can set a positive integer in `devices.daily_upload_limit`
for a single linked device. Setting it back to NULL restores the default.

## Open questions

- Whether free should allow secret/password or reserve those for claimed-only (today: claimed required for private/secret).

## Milestones

- [x] Consistent branding and controls across the workspace and all public pages

- [x] Unified admin and gallery navigation, searchable user roles, individual quota dialogs and artifact lifetime indicators

- [x] First verified administrator, account usage, per-user quotas and environment-bounded upload settings

- [x] Device token init, upload, viewer, raw R2
- [x] Access claim, private ACL, secret links, password + expiry
- [x] Search all active account artifacts by title or filename, filter by visibility and browse pages by age, expiry or size
- [x] Dashboard delete / device revoke / rotate / labels
- [x] Multipart up to 1GB (paid); MIME inference; MD + local image rewrite
- [x] Env-var limits (replaced free/paid plans)
- [x] Secret share rotate / revoke (kill leaked `?s=` without deleting)
- [x] Patch expiry after upload (`expires` / expire now)
- [x] Open source + self-hosting (ADR-0003)
- [x] Docker runtime and visibility policy via env vars (ADR-0005, phase 1)
- [x] GCS, IAP and BigQuery adapters, and S3-compatible storage
- [x] Admin settings bounded by environment visibility, artifact count and retention
- [ ] Production hardening: alerts / on-call beyond Worker observability
