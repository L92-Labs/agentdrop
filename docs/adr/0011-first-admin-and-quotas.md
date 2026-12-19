# ADR-0011 — First administrator and account quotas

Migration 0009 records the earliest account with an identity subject. For an
empty database a trigger records the first verified account in its insertion
transaction. The singleton is independent of email changes and survives
account deletion. A nonempty administrator allowlist replaces this fallback.

Both runtimes read instance policy independently of admin access. Environment
limits bound instance settings. Account storage and artifact caps can further
restrict them. Uploads use the device owner while dashboard and account views
use the signed-in account. Multipart completion checks the current policy
again. The administration page uses same-origin forms without client scripts.
