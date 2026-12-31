# Security

- Read-only: this server only GETs public JSON from https://tabideals.com. No credentials, no writes, no arbitrary URLs (fixed host, validated slug/month).
- Inputs validated with zod; slug is `[a-z0-9-]` only (no path traversal), month is `YYYY-MM`.
- Requests time out after 10s, redirects are rejected, responses cached 1h.
- Report issues: hello@tabideals.com
