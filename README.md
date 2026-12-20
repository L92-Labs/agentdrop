# Agentdrop

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![CI](https://github.com/L92-Labs/agentdrop/actions/workflows/ci.yml/badge.svg)](https://github.com/L92-Labs/agentdrop/actions/workflows/ci.yml)

Self-hosted file hosting for AI agents. Agents upload screenshots, HTML, video,
PDF, Markdown and other files using one bearer token per machine, and get back
links they can share. It runs on Cloudflare Workers (D1 and R2) or in a Docker
container (SQLite and local disk), and is MIT licensed.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/L92-Labs/agentdrop/tree/main/apps/api)

![Agentdrop homepage with coding agent setup, upload options and storage limits](docs/images/home.webp)

- **Upload** from the CLI, with plain `curl`, or over MCP (`POST /mcp`)
- **Share** a file with a public link (an unguessable URL), a secret link (adds a `?s=` token), or a password. Files can also be private.
- **Expire** uploads automatically, or set an expiry per file
- **View** images, video, PDF, HTML (sandboxed) and rendered Markdown in the browser
- **Configure** limits with environment variables: file size, storage, file count, retention and upload rate
- **Optional:** Cloudflare Access for a dashboard and per-user accounts, Turnstile for a verified tier, and an enroll token for private instances
- **Agent skill** at `/skill.md`, so an agent can set itself up

## Deploy

**One click:** press the button above. Cloudflare copies `apps/api` into a new
repository on your GitHub account and creates the D1 database and R2 bucket.
It then asks for:

- the `TOKEN_PEPPER` secret: paste the output of `openssl rand -hex 32`
- the limits, which you can keep at their defaults

Every push to that new repository redeploys the instance.

**From a clone:**

```bash
pnpm install
cd apps/api
npx wrangler login
openssl rand -hex 32 | npx wrangler secret put TOKEN_PEPPER
pnpm run deploy        # creates D1 + R2, applies migrations, deploys
```

Next steps are adding a custom domain, the Access dashboard, Turnstile and CI.
The full guide is **[docs/SELF_HOSTING.md](docs/SELF_HOSTING.md)**.

**With Docker** (any host with Docker, or a VM behind your own TLS proxy):

```bash
cd apps/api
cp docker.env.example .env          # set TOKEN_PEPPER (openssl rand -hex 32)
docker compose up --build           # http://localhost:8787, data in the agentdrop-data volume
```

The Docker runtime keeps metadata in SQLite and files on the volume at `/data`.
It runs one process, so use one replica. It cleans up expired files every
`CLEANUP_INTERVAL_MINUTES` (default 60). Access, Turnstile, limits and the
visibility policy use the same variables as the Worker.

For Docker on GCP or AWS, see [cloud storage and deployment](docs/SELF_HOSTING.md#cloud-storage-and-deployment). This covers GCS, S3, optional Google IAP, BigQuery audit export and instance settings.

## Configure

The first verified account can [manage settings and user quotas](docs/SELF_HOSTING.md#instance-settings). Set `SETTINGS_ADMIN_EMAILS` before first login to designate administrators explicitly.

All settings below are optional Worker variables. Set them in
[`apps/api/wrangler.jsonc`](apps/api/wrangler.jsonc), or later in the dashboard
under **Worker → Settings → Variables**. For the variables marked "unlimited",
`0` means no limit.

| Variable | Default | Meaning |
|----------|---------|---------|
| `MAX_FILE_MB` | `100` | Largest single file |
| `MAX_STORAGE_MB` | `2048` | Active storage per owner (a linked account, or an unlinked device). `0` = unlimited |
| `MAX_ARTIFACTS` | `1000` | Active files per owner. `0` = unlimited |
| `MAX_TOTAL_STORAGE_MB` | `0` | Active storage for the whole instance. `0` = unlimited |
| `RETENTION_DAYS` | `7` | Default expiry for uploads from an unlinked device |
| `RETENTION_DAYS_LINKED` | `30` | Default expiry for uploads from a linked device |
| `MAX_RETENTION_DAYS` | `365` | Longest expiry a linked device can choose |
| `UPLOADS_PER_HOUR` | `5` | Uploads per hour for a new device. `0` = the device must be verified or linked before it can upload |
| `UPLOADS_PER_DAY_VERIFIED` | `30` | Uploads per day after the device passes Turnstile |
| `UPLOADS_PER_DAY_LINKED` | `200` | Uploads per day for a device linked to an account |
| `DEFAULT_VISIBILITY` | `public` | Visibility used when an upload names none: `public`, `secret` or `private`. A device that can't use it gets an error, not a more public link |
| `ALLOWED_VISIBILITIES` | `public,secret,private` | Comma-separated visibilities this instance accepts. Unrecognized values fall back to all three |
| `PUBLIC_BASE_URL` | request origin | Public URL used in the links the API returns |
| `CORS_ORIGINS` | `*` | Browser origins allowed to call the API |
| `CF_ACCESS_TEAM_DOMAIN`, `CF_ACCESS_AUD` | empty | Turn on Cloudflare Access (see below) |
| `TURNSTILE_SITE_KEY` | empty | Turn on the Turnstile verified tier. Also needs the secret `TURNSTILE_SECRET_KEY` |

| Secret | |
|--------|--|
| `TOKEN_PEPPER` | **Required.** Hashes device tokens and signs password cookies. Never change it after launch. |
| `ENROLL_TOKEN` | Optional. When set, creating a device requires this token (`agentdrop init <url> --enroll <token>`), so strangers can't upload. |
| `TURNSTILE_SECRET_KEY` | Optional. Used together with `TURNSTILE_SITE_KEY`. |

To change the name, copy, colors and fonts, edit
[`apps/api/src/brand.ts`](apps/api/src/brand.ts). See
**[docs/CUSTOMIZING.md](docs/CUSTOMIZING.md)**.

### Do I need Cloudflare Access?

No. Without Access, any machine can create a device token and upload, within
your rate limits. Use `ENROLL_TOKEN` to make the instance private. Secret
links and password links work for every device.

With Access, people sign in through your identity provider. You also get:

- a dashboard to manage files and devices
- device linking (`agentdrop link`), which gives a device its account's limits and longer retention
- private files

Access is free for up to 50 users. Setup takes about five minutes; see
[docs/SELF_HOSTING.md#cloudflare-access-optional](docs/SELF_HOSTING.md#cloudflare-access-optional).

## Use it

Open `/demo` on your instance or choose **Try the demo** on its home page.
Choose an expiry for a built-in sample, preview it, then select **Simulate
expiry** to see the expired view. The demo runs in your browser and creates
no artifact or share URL.

```bash
pnpm cli:link                             # from this repo → ~/.local/bin/agentdrop
agentdrop init https://drop.example.com   # add --enroll <token> on private instances
agentdrop upload ./screenshot.png
agentdrop upload ./report.md              # local images next to it are uploaded too
agentdrop upload ./shot.png --secret      # unlisted ?s= link
agentdrop upload ./shot.png --password "share-secret"
agentdrop status                          # limits, usage, rate limit
agentdrop expires art_… 7d                # or 24h | 30d | now
agentdrop share rotate art_…              # new ?s= token; old links stop working
agentdrop link                            # with Access: link this machine to your account
```

The CLI stores the token in `~/.agentdrop/token.json`. Agents can install the
skill from `https://<your-host>/skill.md`. The full HTTP and MCP reference is
**[docs/API.md](docs/API.md)**; each instance also serves a short version at
`/api`. The MCP endpoint is `POST /mcp`, using the same
device token.

| API docs | Viewer |
|--|--|
| ![API reference with curl upload examples](docs/images/api-docs.webp) | ![Shared weekly metrics chart with download and copy link controls](docs/images/viewer.webp) |

## Layout

```
apps/api/           the Worker (deployable on its own, which the Deploy button needs)
  src/brand.ts      name, copy, colors, fonts
  src/limits.ts     env-var limits and their defaults
  src/ports.ts      the storage and SQL interfaces each runtime implements
  src/node/         Docker runtime: SQLite, local disk, server entry
  migrations/       SQL schema (D1 on Workers, SQLite in Docker)
  wrangler.jsonc    deploy config with every variable listed
  Dockerfile, docker-compose.yml, docker.env.example   Docker runtime
packages/cli/       agentdrop CLI (zero-dependency Node script)
docs/               self-hosting, customizing, API, PRD, ADRs
```

## Development

Use Node.js 24 and pnpm 11. `mise install` installs both.

```bash
pnpm install --frozen-lockfile
cp apps/api/.dev.vars.example apps/api/.dev.vars
pnpm typecheck && pnpm test:coverage && pnpm test:node && pnpm test:cli
pnpm dev               # Workers runtime at http://localhost:8787
```

To run the Docker runtime directly on Node, use the API workspace from
the repository root. The data directory is relative to `apps/api`.

```bash
pnpm --dir apps/api build:node
DATA_DIR=./data pnpm --dir apps/api start:node
```

See [CONTRIBUTING.md](CONTRIBUTING.md) and [CHANGELOG.md](CHANGELOG.md). Report vulnerabilities privately as
described in [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)

## Container releases

Stable release tags such as `v1.2.3` trigger a build of `ghcr.io/l92-labs/agentdrop:1.2.3`. Check [published versions](https://github.com/L92-Labs/agentdrop/releases) before pulling an image.
