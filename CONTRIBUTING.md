# Contributing

## Local run
npm install && npm test && node src/server.js

## Conventions
- Read-only tools only. New data sources or write operations start as an issue.
- Validate inputs with zod; fixed domain allowlist; no arbitrary URLs.
- Version stays 0.1.0 until first release; version changes only in a release PR with CHANGELOG entry.
- Conventional commits (feat/fix/docs/chore).
