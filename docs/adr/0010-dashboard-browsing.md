# ADR-0010 — Dashboard search and pagination

The dashboard previously fetched the latest 200 active artifacts and used
that list length as the account total. Older files were unreachable.

Apply account and expiry constraints, literal search, and visibility filters
in SQLite and D1 before selecting 24 rows. Use a fixed sort expression with
an ID tie-breaker. Keep the account total independent of filters. Use GET
forms and links so navigation works without JavaScript and browser history
preserves the search. Search terms are visible in URLs.

Offset pagination supports direct page links. Concurrent edits can move
rows between pages. Clamp stale page numbers and reload after mutations
that affect membership, ordering or usage.
