# ADR-0006 — Cloud deployments and instance policy

Date 2026-12-07 · Status accepted

Docker continues to use single-replica SQLite for operational metadata. The GCS
XML and S3 backends share the V4-signed object-store adapter, including native
multipart operations. Opaque app keys are encoded as provider object names. IAP
verification is an optional runtime identity binding. Its account subjects are
separate from Cloudflare Access subjects.

BigQuery is an audit destination. SQLite triggers queue minimal artifact events
in the metadata transaction. The Node runtime exports batches and retries
failed rows. The Worker leaves collection disabled.

Verified administrators may save a narrower instance policy. Uploads and expiry
edits use the effective intersection with the environment policy. Tightening the
environment takes effect even when an older override remains stored.
