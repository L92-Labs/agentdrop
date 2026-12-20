# 0015. Shared navigation and selective prefetch

Accepted

Switching from Home to the gallery moved the navigation and required sequential database calls. Keep server-rendered links with one shared header. Personalize it only for verified accounts and mark those responses private and non-storable.

Use browser speculation rules for fixed first-party destinations. Warm Home and API, the signed-in gallery from other primary pages, and admin links while the menu is open. Exclude logout, shares, forms and arbitrary filtered URLs. Do not persist HTML in client storage. Browsers may skip speculation. Normal navigation still works.

Read existing identities before attempting an upsert. Fetch independent gallery data concurrently, keeping page clamping for later pages. This reduces latency on cold navigations too. The tradeoff is extra GETs for unused preloads and an extra read on first sign-in.
