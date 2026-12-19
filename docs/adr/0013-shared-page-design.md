# ADR-0013 — Shared page design

Supersedes the separate public shell in ADR-0012. Opening an artifact from
the gallery used to change the branding, typography and action styles.
All Agentdrop pages now share header markup, brand tokens, local fonts,
controls and responsive navigation. Each page adds only its layout rules.

Public links work without a workspace session. Their navigation links to
Home, Dashboard and API without fetching an account or showing admin tabs.
Raw files and sandboxed HTML previews remain separate from the host UI.
