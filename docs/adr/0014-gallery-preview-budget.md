# ADR-0014 — Bound gallery preview traffic

Use the stored byte count to reserve up to 3 MB per page in display order,
with a 1.5 MB per-image ceiling so one image cannot consume the full budget.
Skip unknown sizes, password gates and files that do not fit. Later small
images can still use the remaining budget. The limit covers original image
payloads, excluding headers, page markup and fonts.

Both runtimes can enforce this while rendering HTML. This avoids another
image service, stored derivatives and cleanup work. Full downloads and
viewer access are unchanged. Reconsider derivatives if large-image browsing
becomes a common workflow.
