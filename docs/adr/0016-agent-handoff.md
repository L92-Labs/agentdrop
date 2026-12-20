# 0016. Agent handoff and tag lifetimes

Accepted

Use a bounded array of normalized key=value strings on each artifact and pending multipart upload. SQLite and D1 support JSON membership queries. This keeps writes atomic and avoids a separate catalogue of deleted files. The cost is an owner-scoped scan for suggestions. Revisit indexed tag rows if owner collections grow substantially.

Store curated values and lifetime rules in the existing instance policy. Suggestions from active files stay scoped to the account or unlinked device. A tag is optional, so these rules cannot replace global retention limits. Save absolute hard deadlines on new artifacts and check them atomically for dashboard, API and MCP changes. Do not rewrite prior files when an administrator edits the policy.

Render localized Home content on the server, keyed by the language query or Accept-Language. Keep machine commands stable across locales.
