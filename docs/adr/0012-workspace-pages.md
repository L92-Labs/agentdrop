# ADR-0012 — Workspace pages

Settings, Users and Artifacts share a server-rendered layout. The public site
and viewers retain the existing page shell. Both runtime bundles carry the
illustrations and licensed Latin fonts. A versioned stylesheet lets the
browser cache the fonts without contacting a third party.

This supersedes the script-free admin UI decision in ADR-0011. A script
authorized by a per-response nonce opens native quota dialogs and keeps
the allowed and default visibility controls in sync. POST handlers retain
the existing origin, identity and policy checks. Admin pages send referrers
only to their own origin so browsers include Origin on form submissions.

The gallery loads real thumbnails for unlocked images. Other file types
use illustrations. User-supplied HTML is never embedded in an admin page.
