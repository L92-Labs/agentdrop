# Changelog

All notable changes are listed here. Versions follow [SemVer](https://semver.org/).

## Unreleased

### Changed
- Viewer: `download` is the primary action. The action bar stays in view while a long file scrolls.
- Viewer: a file the browser cannot preview is shown as a file glyph with its name, and the page lists the file size.
- Viewer: plain-text files take the page colors instead of a white frame (when the file is served from the same origin).
- Password gate: lists the file type and size.
- Landing and API pages: a command wider than its box wraps, so it can be read in full on a phone.
- Landing: on a phone the two secondary buttons share one row under the primary action.

### Fixed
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
