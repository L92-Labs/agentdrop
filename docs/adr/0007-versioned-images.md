# ADR-0007 — Versioned container images

Publish the Node runtime from the existing Dockerfile when maintainers tag a stable release on main. Pin the shared release workflow by commit. Use a numbered GHCR tag so a self-hosted instance can choose when to upgrade. The Worker deployment continues to follow main independently.
