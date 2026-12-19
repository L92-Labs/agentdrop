# Self-hosting Agentdrop

Agentdrop runs as a single Cloudflare Worker with one D1 database and one R2
bucket. The Workers free plan is enough to try it. It also runs as one Docker
container; see [Run with Docker](#run-with-docker-optional).

| Step | Required? | What you get |
|------|-----------|--------------|
| [Deploy](#deploy) | yes | Uploads, the viewer, CLI, MCP, the skill, secret and password links |
| [Run with Docker](#run-with-docker-optional) | optional | The same app in one container, with SQLite and a volume instead of D1 and R2 |
| [Custom domain](#custom-domain) | recommended | `https://drop.example.com` |
| [Private instance](#private-instance-enroll-token) | optional | Only people you give the token to can create devices |
| [Cloudflare Access](#cloudflare-access-optional) | optional | Dashboard, accounts, device linking, private files |
| [Turnstile](#turnstile-optional) | optional | A higher upload tier for unlinked devices that prove they're human |
| [Limits](#limits) | optional | File size, storage, file count, retention, upload rate |
| [CI deploys](#deploy-from-github-actions) | optional | Deploy from your own fork on every push |

R2 must be enabled once on the account: go to **Dashboard → R2** and accept
the terms. The R2 free tier covers small instances.

## Deploy

### Option A: Deploy to Cloudflare button

Press the button in the README. Cloudflare:

1. Copies `apps/api` into a new GitHub repository on your account.
2. Creates the D1 database and R2 bucket.
3. Asks for the `TOKEN_PEPPER` secret (paste `openssl rand -hex 32`) and shows
   the variables, which all have working defaults.
4. Builds and deploys. The deploy script applies the D1 migrations.

Every later push to that repository redeploys through Workers Builds. You can
change the variables at any time in **Worker → Settings → Variables**.

### Option B: from a clone

Use Node.js 24 and pnpm 11 (`mise install` pins both).

```bash
pnpm install
cd apps/api
npx wrangler login            # or export CLOUDFLARE_API_TOKEN (+ CLOUDFLARE_ACCOUNT_ID)
openssl rand -hex 32 | npx wrangler secret put TOKEN_PEPPER
pnpm run deploy
```

If your login has access to several accounts, set `CLOUDFLARE_ACCOUNT_ID`
first. Otherwise the piped `secret put` can't prompt you to choose an account.

On the first run Wrangler creates the D1 database (`agentdrop`) and the R2
bucket (`agentdrop-data`), then migrates. On later runs it migrates first,
then deploys. A first interactive deploy may write `database_id` into
`wrangler.jsonc`; keep it in your fork.

**Never change `TOKEN_PEPPER` after launch.** It signs out every device and
breaks every password link.

### Check it

```bash
curl https://<your-host>/readyz           # {"ok":true,"db":true}
agentdrop init https://<your-host>        # from the repo: pnpm cli:link first
agentdrop upload ./README.md
```

## Custom domain

The zone must be on Cloudflare. In `wrangler.jsonc`:

```jsonc
"routes": [{ "pattern": "drop.example.com", "custom_domain": true }],
"workers_dev": false,
"vars": { "PUBLIC_BASE_URL": "https://drop.example.com", ... }
```

Then run `pnpm run deploy`, or add the domain under **Worker → Settings →
Domains & Routes** if you used the button. `PUBLIC_BASE_URL` may stay empty;
links then use whichever hostname the request came in on.

## Private instance (enroll token)

Out of the box anyone who finds your URL can create a device and upload. Your
rate limits and storage limits still apply. To restrict who can create a device:

```bash
openssl rand -hex 24 | npx wrangler secret put ENROLL_TOKEN
```

Give the token to your users. They enroll with
`agentdrop init https://<host> --enroll <token>`, or set
`AGENTDROP_ENROLL_TOKEN`. Devices that already exist keep working.

## Cloudflare Access (optional)

Without Access there are no accounts:

- every device is anonymous
- secret and password links work for everyone
- `/dashboard` and `agentdrop link` report that the feature is off

With Access, people sign in through your identity provider (Google, GitHub,
Okta, one-time PIN and others). Once Access is on:

- **Dashboard** at `/dashboard` lists files and devices, and lets people
  delete, rotate and revoke links and change expiry.
- **Linking**: `agentdrop link` ties a machine to the signed-in account. The
  device gets `UPLOADS_PER_DAY_LINKED`, `RETENTION_DAYS_LINKED`, custom
  expiry, and private files. Only the owning device can fetch a private file,
  through the API or CLI with its token.
- Storage and file-count limits then apply per account rather than per device.

Setup:

1. In **Zero Trust → Settings**, note your team domain, e.g. `https://acme.cloudflareaccess.com`.
2. Go to **Access → Applications → Add → Self-hosted** and create one application:
   - Destination `drop.example.com/dashboard`, plus a second destination `drop.example.com/link`
   - Policy: allow the emails, email domains or IdP groups who should have accounts
3. Copy the application's **Audience (AUD) tag**.
4. Set the variables and redeploy:

   ```jsonc
   "CF_ACCESS_TEAM_DOMAIN": "https://acme.cloudflareaccess.com",
   "CF_ACCESS_AUD": "<aud-tag>"
   ```

The Worker verifies each Access JWT's signature against your team's public
keys, and checks the AUD, issuer and expiry. If either variable is empty,
Access stays off.

Use a custom domain with `workers_dev: false`. Access protects hostnames, so a
`*.workers.dev` URL would otherwise stay reachable without it. The signature
check still blocks forged logins there.

## Turnstile (optional)

Turnstile gives a higher upload tier to unlinked devices that prove a human is
behind them.

1. Go to **Dashboard → Turnstile → Add widget**, add your hostname, and choose mode *Managed*.
2. Set `TURNSTILE_SITE_KEY`, and set the secret with `npx wrangler secret put TURNSTILE_SECRET_KEY`.
3. Rate-limited uploads now return a `verify_url`. After the challenge, the
   device gets `UPLOADS_PER_DAY_VERIFIED` uploads per day.

## Limits

Every limit is an environment variable (a Worker variable, or a line in the
Docker `.env`); the table in the [README](../README.md#configure)
lists them all. Some examples:

```jsonc
// Small team instance: 50 MB files, 500 MB and 200 files per person, 3-day expiry
"MAX_FILE_MB": "50", "MAX_STORAGE_MB": "500", "MAX_ARTIFACTS": "200", "RETENTION_DAYS": "3"

// Cap the whole bucket at 20 GB (uploads then get 507 instance_storage_full)
"MAX_TOTAL_STORAGE_MB": "20480"

// Only linked or verified devices may upload
"UPLOADS_PER_HOUR": "0"
```

Changes made in the dashboard take effect immediately. Changes in
`wrangler.jsonc` take effect on the next deploy. To raise the daily upload
limit of one linked device:
`npx wrangler d1 execute DB --remote --command "UPDATE devices SET daily_upload_limit = 1000 WHERE id = 'dvc_…'"`.

## Run with Docker (optional)

The Docker image runs the same app. Metadata goes in SQLite and files go on a
volume, so you don't need a Cloudflare account. Use it on any host with Docker.

```bash
cd apps/api
cp docker.env.example .env          # set TOKEN_PEPPER: openssl rand -hex 32
docker compose up --build           # http://localhost:8787
```

- **Data:** the `agentdrop-data` volume holds `agentdrop.sqlite` and `objects/`
  under `/data`. Back up that volume.
- **One replica only.** SQLite is a single-writer database on one host.
- **TLS:** put a proxy in front (Caddy, Traefik, or a load balancer) and set
  `PUBLIC_BASE_URL` to the public URL.
- **Settings:** the Worker variables in the [README](../README.md#configure)
  work the same way in `.env`. Access works when the container is reached
  through Cloudflare (for example a tunnel).
- **Cleanup:** expired files are removed every `CLEANUP_INTERVAL_MINUTES`
  (default 60).
- To run directly on Node.js 24, follow the [development instructions](../README.md#development).

## Deploy from GitHub Actions

`.github/workflows/ci.yml` runs the checks on every push and pull request. On
`main` it also deploys, but only after the checks pass and only once the
repository has these secrets:

| Secret | Value |
|--------|-------|
| `CLOUDFLARE_API_TOKEN` | Token with *Workers Scripts: Edit*, *D1: Edit* and *Workers R2 Storage: Edit*. Add *Zone → Workers Routes: Edit* for a custom domain. |
| `CLOUDFLARE_ACCOUNT_ID` | Your account ID |
| `WRANGLER_CONFIG` *(optional)* | Full `wrangler.jsonc` for your instance, to keep hostnames and Access IDs out of a public fork |

Optionally, set the repository variable `E2E_BASE_URL` to run a live smoke
test after each deploy. `TOKEN_PEPPER` is a Worker secret, not a CI secret:
set it once with `wrangler secret put`. Until you do, the Worker answers 503.

To keep a private config while tracking the public repository, put it in
`apps/api/wrangler.<name>.local.jsonc` (gitignored) and deploy with
`WRANGLER_CONFIG=wrangler.<name>.local.jsonc pnpm run deploy`.

## Operations

- **Health:** `/healthz` shows the Worker is up. Point uptime monitors at `/readyz`, which also checks D1.
- **Logs:** Workers observability is on. Each request logs a structured line with a `requestId`.
- **Cleanup:** a cron job deletes expired files from R2 and D1 every day at 04:00 UTC.
- **Rollback:** run `npx wrangler rollback`. Migrations only add tables and columns.
- **Upgrade:** pull upstream (or sync your button-created repo), run `pnpm install`, then `pnpm run deploy`.

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| `503 Server misconfigured: set TOKEN_PEPPER` | Run `wrangler secret put TOKEN_PEPPER` |
| `401 enroll_token_required` | The instance has `ENROLL_TOKEN` set. Run `agentdrop init <url> --enroll <token>` |
| Dashboard says "not enabled" | Set both `CF_ACCESS_TEAM_DOMAIN` and `CF_ACCESS_AUD` |
| Dashboard returns `401` | `CF_ACCESS_AUD` doesn't match the Access application's AUD tag, or the path isn't behind that application |
| Links point at the wrong host | Set `PUBLIC_BASE_URL` |
| `deploy: could not check the D1 database` | Check the API token's D1 permissions and `CLOUDFLARE_ACCOUNT_ID` |
| R2 errors on first deploy | Enable R2 once in the dashboard |

## Cloud storage and deployment

The Docker image can run on GCP or AWS. Keep the SQLite metadata database on
a persistent volume attached to a single replica. Provision the bucket and
ingress in your own account.

| Setting | Use |
| --- | --- |
| `OBJECT_STORE` | `disk` (default), `gcs` or `s3` |
| `OBJECT_BUCKET` | Private bucket for artifact bytes |
| `OBJECT_ACCESS_KEY`, `OBJECT_SECRET_KEY` | Cloud Storage HMAC keys for GCS, or AWS/S3 credentials |
| `OBJECT_REGION` | Bucket region for S3 (defaults to `us-east-1`), or `auto` for GCS |
| `OBJECT_SESSION_TOKEN` | Required with temporary AWS credentials |
| `OBJECT_ENDPOINT` | Override the provider origin for S3-compatible services |
| `OBJECT_ALLOW_INSECURE_HTTP` | Set to `true` only for trusted local emulators |

GCS uses the XML interoperability API. Give the storage identity permission to
put, get, delete and manage multipart uploads in the bucket. Use a dedicated
bucket and block direct public access. Keep Agentdrop’s database and object
store together when backing up or moving an instance. Changing the backend alone
does not copy existing objects.

### Optional Google IAP

Configure IAP on the ingress and set `IAP_AUDIENCE` to the **Signed Header JWT
Audience** shown by Google. The Node runtime verifies the ES256 assertion on
every route except health checks. Set `PUBLIC_BASE_URL` to the public HTTPS
origin. Public artifact visibility remains subject to the IAP gate while it is
enabled. For CLI automation, set `AGENTDROP_IAP_ORIGIN` to that exact HTTPS origin
and `AGENTDROP_IAP_TOKEN` to an IAP programmatic credential. The CLI passes it
via `Proxy-Authorization` alongside its own device credential. Leave the
audience unset for deployments without IAP.

[Google IAP signed headers](https://docs.cloud.google.com/iap/docs/signed-headers-howto) · [IAP programmatic authentication](https://docs.cloud.google.com/iap/docs/authentication-howto)

### Optional BigQuery audit export

Set all three of `BIGQUERY_PROJECT`, `BIGQUERY_DATASET`, and `BIGQUERY_TABLE`.
Run the container on a Google workload that provides metadata server
credentials. Give its runtime identity permission to append to the destination
table. Create the table with these columns:

- `artifact_id`, `event_type`, `visibility` as STRING
- `size_bytes`, `event_time_ms` as INT64

The database queues upload and deletion events in the same transaction as the
metadata change. Failed rows retry with backoff. Export is at least once and
uses BigQuery's best-effort deduplication. Artifact contents, filenames,
passwords and share tokens stay out of the export.

### Instance settings

The first account authenticated by Cloudflare Access or Google IAP becomes
the administrator. On upgrade, migration 0009 selects the earliest existing
account with an identity provider subject. Restrict sign-in before opening a
new instance. Set `SETTINGS_ADMIN_EMAILS` to a comma-separated list of verified
admin emails to replace first-account access. Set it to `off` to disable the
admin UI. Clearing it restores first-account access. Stored policies still apply.

Open **Dashboard → Instance settings**. Choose the default visibility and
which visibility options uploads may use. Clear all options to pause uploads.
For example, disable public and choose private to require linked devices for
new uploads. Existing shares and expiry timestamps stay unchanged.

The form shows environment values for all ten limits. Stored settings can
tighten those limits. Zero storage or artifact count inherits the environment
quota. Zero new or verified device rate blocks that tier. A device-specific
daily upload override still takes precedence over the linked rate.
**Reset to environment** clears the instance policy.

**Users** lists linked devices, active file count and storage usage by account.
Storage and artifact quotas apply across all linked devices. Clear both fields
to inherit the instance limits. A tighter instance limit wins. Reducing quotas
does not delete existing files. Instance reset leaves user quotas in place.

Keep identity providers, admin allowlists, enrollment credentials, secrets,
CORS, public origin, storage and audit infrastructure in deployment configuration.
