#!/usr/bin/env bash
# Reject cloud-vendor SDK dependencies. Adapters call vendor HTTP APIs with fetch + WebCrypto
# (see docs/adr/0005-runtime-adapters.md). Runs in CI (`.github/workflows/ci.yml`).
# Exit non-zero on a violation.
set -euo pipefail
shopt -s globstar nullglob

deny='^(@aws-sdk/|aws-sdk$|@google-cloud/|firebase-admin$|@azure/|azure-|aliyun|mongodb$|@elastic/|datadog|dd-trace$|@sentry/|@?stripe)'
violations=()
for f in **/package.json; do
  case "$f" in *node_modules*) continue ;; esac
  while IFS= read -r dep; do
    [ -n "$dep" ] || continue
    if printf '%s\n' "$dep" | grep -Eq "$deny"; then
      violations+=("$f -> $dep")
    fi
  done < <(jq -r '((.dependencies // {}) + (.devDependencies // {})) | keys[]' "$f")
done

if [ ${#violations[@]} -gt 0 ]; then
  echo "Vendor SDK violation(s) — cloud SDK dependency found:" >&2
  printf '  %s\n' "${violations[@]}" >&2
  echo "Call the vendor's HTTP API with fetch and WebCrypto instead. See docs/adr/0005-runtime-adapters.md." >&2
  exit 1
fi
echo "No vendor SDK dependencies: OK"
