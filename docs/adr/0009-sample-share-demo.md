# ADR-0009 — Sample share demo

Date 2026-12-13 · Status accepted

## Decision

Serve `/demo` through the shared HTML app so both runtimes use the same
viewer styles and Markdown renderer. Ship one built-in Markdown sample with
the page. Keep the selected expiry and preview state in the browser. A button
simulates expiry immediately so visitors can see the expired state without
waiting.

## Consequences

The demo interactions send no requests and create no artifact or share URL.
Reloading the page starts a new demo. The demo retains the instance's existing
request access policy.
