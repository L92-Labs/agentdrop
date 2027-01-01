# Changelog

All notable changes are listed here. Versions follow [SemVer](https://semver.org/).

## Unreleased

- Preview self-contained HTML apps in the gallery and interact with them in the viewer. Raw HTML links download the original file.

- Home shows the current file size and retention limits in one compact summary. Open the info button for tag expiry rules. Public pages and the workspace share API, skill and repository links.

- Copy the agent setup prompt directly from Home or expand it to read the instructions.
- View and revoke linked devices on a separate page. Open it from Workspace or the device count in Artifacts.

- Switch the entire web interface between English, French and Traditional Chinese from any page. The choice persists across visits.
- The setup prompts and agent skill describe tag discovery, uploads and link handoff with expiry.

- Home explains file handoff from AI agents in English, French and Traditional Chinese, with the configured storage lifetimes.
- Discover and attach key=value tags via CLI, API and MCP. Filter artifacts by multiple tags. Administrators can control new values and set default or maximum lifetimes. Apply migration 0010 before deployment.

- New blue file-stack design and shared navigation. Workspace groups devices, administration and logout. Supported browsers can preload likely destinations, and dashboard reads now run concurrently.

### Added
- Settings now shows instance storage alongside visibility and limits. Search Users by email, filter by role and edit quotas in place.
- Artifact cards show file previews and remaining lifetime. Sort by name or oldest upload in addition to the existing orders.
- The first verified account can administer uploads and per-account quotas. A configured admin email list takes precedence. Migration 0009 selects the oldest verified account on upgrade.
- The dashboard now searches all active artifacts, including files beyond the previous 200-file limit. Filter by visibility, sort by date, expiry or size, and bookmark a results page. Cards show file sizes.
- The home page links to a sample share demo at `/demo`. Preview a built-in file with a chosen expiry, then simulate the expired view.
- Stable release tags build a numbered container image for the Node runtime.
- Docker can store objects in GCS or S3 and optionally verify Google IAP identity and export artifact events to BigQuery.
- Verified administrators can tune artifact visibility, counts and retention under the environment policy.
- Docker runtime: `apps/api/Dockerfile`, `docker-compose.yml` and `docker.env.example` run the same app on SQLite and a volume. See [Run with Docker](docs/SELF_HOSTING.md#run-with-docker-optional). The Docker image is built and smoke-tested in CI.
- `DEFAULT_VISIBILITY` and `ALLOWED_VISIBILITIES` set what an upload gets and which visibilities an instance accepts. An explicit visibility the instance doesn't allow returns `403 visibility_not_allowed`.

### Changed
- Landing, setup and API guidance reflect the configured sign-in provider and enrollment policy. Public navigation uses Artifacts consistently.
- Image previews use at most 3 MB of stored image data per gallery page. Heavy images use illustrated placeholders.
- Keyboard users can skip navigation, browse named cards and return to their list position after changes. Device approval shows the device and a cancel link.
- Viewer titles expand without nested scrolling. Tablet roles remain visible, and password feedback identifies the affected field.
- Admin forms keep edits on rejection. Gallery actions identify targets and warn before shortening a lifetime.
- Cloudflare Access logout now appears beside the account in the header on Artifacts, Settings and Users.
- Share viewers, password prompts, home, API docs, demo, device flows and error pages now use the dashboard design.
- The Docker image and standalone server now target Node.js 24 LTS.
- Viewer: `download` is the primary action. The action bar stays in view while a long file scrolls.
- Viewer: a file the browser cannot preview is shown as a file glyph with its name, and the page lists the file size.

### Fixed
- Invalid sharing policies block publication. The CLI accepts an explicit `--public`.
- Direct uploads return a client error for malformed or non-multipart requests. Multipart completion verifies the declared byte count and current visibility policy.
- Viewer: the `delete` button is shown only to the account that owns the file. Other visitors saw it but could never use it.

## 1.0.1 (2026-11-20)

### Fixed
- Viewer: HTML artifacts shared through secret links no longer return 403 in the iframe.
- `/api` page: no longer claims that `/a/:id` returns JSON.

### Added
- Footer "source" link, configured with `BRAND.sourceUrl`. Set it to `""` to hide it.
- `docs/API.md`: full HTTP and MCP reference.

## 1.0.0 (2026-11-20)

First public release.

- Uploads by CLI, `curl` or MCP, with one bearer token per machine.
- Public, secret (`?s=`), password-protected and private links, with per-file expiry.
- Browser viewer for images, video, PDF, sandboxed HTML and Markdown.
- Limits set by Worker variables: file size, storage and file count per owner, total storage, retention, and upload rates per tier.
- Optional Cloudflare Access (dashboard, accounts, device linking), Turnstile (verified tier) and `ENROLL_TOKEN` (private instance).
- White-label settings in `apps/api/src/brand.ts`.
- Deploy to Cloudflare button. D1 and R2 are created automatically, and migrations run on every deploy.
