# API reference

Base URL: your instance, for example `https://drop.example.com`. Each instance
also renders a short version of this page at `/api`. The agent-facing skill at
`/skill.md` includes the limits that instance is running with.

Home, Artifacts and API link to `/`, `/dashboard` and `/api`. The Workspace menu includes linked devices, available sign-out controls and administrator links. The footer links to the API reference, the agent skill and the configured source repository. Home shows effective upload limits and explains how tag rules affect expiry.

All interface pages support English, French and Traditional Chinese. The header selector preserves the current URL parameters. An explicit `lang=en`, `lang=fr` or `lang=zh-TW` on an HTML GET sets the `agentdrop_lang` preference cookie for one year. Without a preference, the browser’s supported languages are considered in priority order, with English as fallback. File contents, tags, commands and API field names remain unchanged.

### Tag discovery and lifetimes

Run `agentdrop tags`, call MCP `list_tags` or request `GET /api/v1/tags` with a device token. The response contains `tags`, `approved_only`, `hard_limit` and `rules`. Administrator suggestions are visible to every device. Open mode also suggests up to 500 distinct tags from the owner's active artifacts. Linked devices share their account's suggestions. Unlinked devices see only their own history and administrator suggestions.

```sh
agentdrop tags
agentdrop upload report.pdf --tag project=website --tag type=report
```

Use repeated `tag` form fields for direct uploads, or `"tags":["project=website","type=report"]` for multipart initiation and MCP. Up to 12 unique keys per file. Keys begin with an ASCII letter and allow ASCII letters, digits, underscores and hyphens up to 32 characters. Keys normalize to lowercase. Values are case-sensitive, begin with a letter or number, and support Unicode letters, marks, digits, dots, underscores and hyphens up to 64 characters. Invalid input returns `invalid_tags`. Device artifact listings include tags. Shared viewer pages omit tags. Repeat `tag` in dashboard queries to require all selected tags.

Settings accepts up to 200 lines such as `project=website` and `type=report 7d`. No lifetime means a suggestion only. The shortest matching lifetime wins. Linked devices may override a default within instance limits. Unlinked uploads cannot use tags to gain time. In hard-limit mode, longer uploads are capped and later extensions beyond the stored deadline return `retention_limit`. Rules affect new uploads. The approved-only setting restricts supplied values but does not require tags. Neither option is enabled by default.

Long viewer titles expand in place. The viewer and other HTML pages use the same local fonts and controls as the dashboard. Raw files retain their original bytes. HTML previews stream the document into a sandboxed `srcdoc` frame.

The [self-hosting guide](SELF_HOSTING.md#run-with-docker-optional) describes running the API on Docker or directly with Node.js 24.

The quick reference and setup prompt reflect enrollment requirements and the configured login provider. The instance never inserts an enrollment token into these examples.

## Authentication

| Who | How |
|-----|-----|
| Machines and agents | `Authorization: Bearer dev_…` (the device token from `POST /api/v1/device/init`) |
| People, optional | Cloudflare Access on `/dashboard/*` and `/link/*`. The Worker verifies the `Cf-Access-Jwt-Assertion` header. |

Errors are JSON in the form `{ "error": "<code>", … }`, sometimes with a `hint`.

## Devices

| Method | Path | Notes |
|--------|------|-------|
| `POST` | `/api/v1/device/init` | Creates a device and returns `device_token` and `device_id`. If `ENROLL_TOKEN` is set, send `X-Enroll-Token: <token>`; otherwise the response is `401 enroll_token_required`. |
| `GET` | `/api/v1/device/status` | Returns `tier`, `rate_limit`, `limits` (file, storage and count caps) and `storage` (current usage), plus `claimed` and `verify_url`. |
| `POST` | `/api/v1/device/label` | JSON `{ "label": "ci-runner-3" }`. |
| `POST` | `/api/v1/device/rotate` | Returns a new `device_token`. The old token stops working immediately. |
| `POST` | `/api/v1/device/revoke` | Revokes this token permanently. |

Tiers:

| Tier | Who | Rate limit |
|------|-----|------------|
| `cold` | New device | `UPLOADS_PER_HOUR` per hour |
| `verified` | Passed Turnstile at `/verify/:deviceId` | `UPLOADS_PER_DAY_VERIFIED` per day |
| `claimed` | Linked to an Access account | `UPLOADS_PER_DAY_LINKED` per day |

## Artifacts

| Method | Path | Notes |
|--------|------|-------|
| `POST` | `/api/v1/artifacts` | Multipart form, see below. |
| `GET` | `/api/v1/artifacts` | Lists this device's artifacts with their URLs. |
| `PATCH` | `/api/v1/artifacts/:id` | JSON `{ "expires": "24h" \| "7d" \| "30d" \| "now" }`. |
| `DELETE` | `/api/v1/artifacts/:id` | Deletes the file and its record. |
| `POST` | `/api/v1/artifacts/:id/share/rotate` | Issues a new `?s=` token for a secret artifact. Old links stop working. |
| `POST` | `/api/v1/artifacts/:id/share/revoke` | Makes a secret artifact private. The file is kept. |

Fields for `POST /api/v1/artifacts`:

| Field | Required | Meaning |
|-------|----------|---------|
| `file` | yes | The file to upload |
| `filename`, `title` | no | Display name and title |
| `visibility` | no | `public` (default, or the instance's `DEFAULT_VISIBILITY`), `secret` or `private`, see below |
| `password` | no | Viewers must enter this password |
| `expires` | no | Linked devices only. For example `24h`, `7d`, up to `MAX_RETENTION_DAYS` |
| `tag` | no | Repeat with one key=value per dimension, such as `project=website` |
| `retention_days` | no | Linked devices only. Expiry as a number of days |

Visibility:

- **Secret** needs a linked device, except when the instance has Access turned off.
- **Private** needs a linked device. Only the owning device token can fetch it.

The response includes `id`, `url` (the viewer), `raw_url`, `visibility`,
`share_token`, `expires_at`, `size_bytes`, `tier` and `uploads_remaining`.

### Large files (multipart)

Files over 95 MB, up to `MAX_FILE_MB`, are uploaded in parts. The CLI does this
automatically.

1. `POST /api/v1/artifacts/multipart` with JSON `{ filename, size_bytes, mime?, title?, visibility?, password?, expires? }`.
   The response contains `upload_id`, `part_size` and `parts_expected`.
2. `PUT /api/v1/artifacts/multipart/:uploadId/parts/:partNumber` with the raw
   bytes of each part. Every part except the last must be at least 5 MB.
3. `POST /api/v1/artifacts/multipart/:uploadId/complete`. The response is the
   same as a normal upload.

To abort an upload, send `DELETE /api/v1/artifacts/multipart/:uploadId`.

### Limit errors

| Status | `error` | Cause |
|--------|---------|-------|
| 429 | `rate_limit_exceeded` | The tier's rate limit was hit. The response includes `verify_url` when Turnstile is on. |
| 413 | `file_too_large` | Over `MAX_FILE_MB` |
| 413 | `storage_quota_exceeded` | Over `MAX_STORAGE_MB` for this owner |
| 413 | `artifact_limit_exceeded` | Over `MAX_ARTIFACTS` for this owner |
| 413 | `use_multipart` | Over 95 MB on the single-request endpoint |
| 507 | `instance_storage_full` | Over `MAX_TOTAL_STORAGE_MB` |
| 403 | `private_requires_claimed_device` / `private_requires_access` | The visibility isn't allowed for this device or instance |
| 400 | `invalid_multipart` | The form body could not be parsed. |
| 415 | `multipart_required` | Direct uploads require multipart/form-data. |
| 403 | `visibility_not_allowed` | The instance doesn't accept this visibility (`ALLOWED_VISIBILITIES`). The `hint` lists the accepted ones. Nothing is downgraded silently. |

## Viewing

| Method | Path | Notes |
|--------|------|-------|
| `GET` | `/demo` | Interactive browser demo with a built-in sample and simulated expiry. Creates no artifact or share URL. |
| `GET` | `/a/:id[?s=token]` | Viewer page (HTML). Use `/r/…` or `GET /api/v1/artifacts` for machine access. |
| `GET` | `/a/:id/render[?s=token]` | HTML in a sandbox with inline JavaScript and CSS, embedded fonts and media, and embedded or HTTPS images. External scripts, fetch and origin storage are blocked. Raw HTML downloads as an attachment. |
| `GET` | `/r/:id/:filename[?s=token]` | Raw bytes from R2 |
| `POST` | `/a/:id/unlock` | Form field `password`. Sets an unlock cookie. |

## Linking (Access only)

| Method | Path | Notes |
|--------|------|-------|
| `POST` | `/api/v1/link/start` | Returns `link_code` and `verify_url`. Open `verify_url` in a browser to approve. Returns 404 `access_not_configured` when Access is off. |
| `GET` | `/api/v1/link/status` | Shows whether this device is linked |
| `GET`/`POST` | `/link/:code` | Approval page, behind Access |
| `GET` | `/api/v1/account` | Devices, artifacts, limits and usage for the signed-in account |
| `GET` | `/dashboard` | Browse artifacts and see the linked device count. Artifact actions include delete, share rotation or revocation and expiry changes. |
| `GET` | `/dashboard/devices` | List active devices linked to the signed-in account. |
| `DELETE` | `/dashboard/devices/:id` | Revoke a device linked to the signed-in account. |

On Cloudflare Access deployments, the header shows Log out beside the signed-in account on Artifacts, Settings and Users.

The browser restores the relevant list position after gallery changes and reports failures inline. The gallery automatically loads up to 3,000,000 bytes of original images per page, up to 1,500,000 per preview, excluding subresources. HTML previews load automatically when visible, regardless of size. Scrolling them out of view unloads them. Returning starts a fresh preview. Password-protected files show an illustration. Opening a file still loads its original content.

The dashboard lists active artifacts for the signed-in account, 24 per page.
Use `q` for a literal substring of the title or filename (up to 200 characters,
ASCII case-insensitive), `visibility` for `all`, `public`, `private` or `secret`,
and `sort` for `newest` (default), `oldest`, `name` (title or filename), `expiry` (soonest) or `size` (largest).
Pages start at 1. For example, `/dashboard?q=report&visibility=private&sort=size&page=2`.
Search terms appear in the URL and browser history.

## MCP

`POST /mcp` speaks JSON-RPC (MCP `initialize`, `tools/list`, `tools/call`)
with the same device bearer token.

| Tool | Purpose |
|------|---------|
| `upload_artifact` | Upload `content_base64` (keep it small), with optional `filename`, `mime`, `visibility`, `password` and `expires`. Without content, it returns a curl command. |
| `list_artifacts` | List this device's artifacts |
| `delete_artifact` | Delete an artifact by `id` |
| `set_expiry` | Set an artifact's expiry: `id` plus `expires` (`24h`, `7d` or `now`) |
| `rotate_share` / `revoke_share` | Rotate or revoke secret links |
| `device_status` | Tier, limits and usage |
| `link_device` | Start the Access linking flow |

## Health

- `GET /healthz` checks that the Worker is up. It never touches D1.
- `GET /readyz` also checks D1. It returns 503 when D1 is down.

## Instance settings

Browser forms requesting `application/json` receive a redirect URL on successful saves and a message with an optional field on validation failure. Fractional MB are rounded down to whole bytes. Positive values below one byte are rejected.

The first verified account is the administrator unless `SETTINGS_ADMIN_EMAILS`
overrides it. See [instance settings](SELF_HOSTING.md#instance-settings).
`GET /dashboard/settings` displays upload policy and environment limits.
`?tab=users&page=1` lists 25 accounts per page. Use `q` to search by email or account ID when
the email is absent. Filter with `role=admin`, `role=member` or `role=all`.
The settings page shows active storage for the whole instance. The artifact
gallery shows only the signed-in account. Same-origin form submissions
to `POST /dashboard/settings` update policy, reset it with `reset=true`, or
set user quotas using `account`, `storage` (MB) and `artifacts`. Blank quotas
inherit the instance limits. Successful changes redirect with HTTP 303.
Device status and account responses include effective owner quotas.

With Google IAP enabled, all endpoints except `/healthz` require a valid IAP
assertion in addition to any endpoint-specific device credential.
