# Change record: fix/test-mongodb-security

Status: IMPLEMENTED; split-candidate functional verification complete
Date: 2026-12-09

## Scope and authorization
The maintainer requested two PRs for the approved development-tool maintenance (NFR-003/NFR-004).
This second unit updates only MongoMemoryServer; the first updates Nest CLI. Both target main
and must pass their exact-head CI before the separately authorized merge.

## Change and rationale
Pin `mongodb-memory-server` from 11.3.0 to 12.0.0. Reuse the exact npm-generated memory-server
dependency records from the previously verified combined candidate, without resolving newer
versions. Its 12 changed development lock records include core 12.0.0 and test driver 7.10.0
within the declared `^7.9.0` range, replacing the vulnerable `~7.5.0` driver line.
Mongoose 9.12.2 and its production driver 7.8.0 remain unchanged. The server used by disposable
tests defaults to MongoDB 8.3.16 rather than 8.2.6; its first run may download about 85 MB.
Existing `create`, `getUri` and `stop` calls need no source or test changes. This does not upgrade
Atlas or migrate any stored data. The CLI unit has separate audit outcomes; do not claim a zero
full audit merely because the memory-server advisories disappear.

## Architecture and alternatives
No executable source, tests, CI, API, patterns or inward dependency boundaries change.
Existing generic variant registrations are unaffected. No forced fixes, overrides or unrelated
dependency upgrades are used. Rollback restores only this memory-server manifest/lock unit and
its documentation, but reintroduces the vulnerable test-driver range.

## Verification
MMS-only clean installation passed all 240 cases (149 business, 21 architecture, 26 integration,
24 Fit seed and 20 Sort seed), typecheck, lint, build and installed-graph validation. The parent
repeated build; independent verification confirmed this exact 12-record closure and passed
default 8.3.16 MongoDB CRUD/empty-collection/stop probes with driver 7.10.0 in an isolated copy.
No production lock records, source, tests or CI changed. This independently landable graph has
two moderate CLI-chain packages awaiting the first PR, zero critical packages and a zero
production audit. The final combined graph must retain only the disclosed low CLI advisory.
Native review of the original combined candidate was explicitly omitted, not approved.
Any assessment of this split candidate is recorded separately; no receipt is claimed.
After CLI PR #105 landed, the second branch was reconciled with main. The only merge conflict
was an appended usage record; both entries were preserved. The final manifest and lock match
the previously verified combined candidate byte-for-byte. A new clean installation and all
240 tests, typecheck, lint, build and dependency validation passed on the combined graph.
The final full audit reports two low CLI-chain packages from one advisory, no moderate/high/
critical packages, and zero production advisories.
Risk: item 5 (disposable database test environment). No diagram or real-user data changes.

## Sources and assistance
- [Version 12 migration](https://github.com/typegoose/mongodb-memory-server/blob/v12.0.0/docs/guides/migration/migrate12.md)
- [Core 12 metadata](https://registry.npmjs.org/mongodb-memory-server-core/12.0.0)
- Codex assisted with the maintainer-authorized split and verification; formal spec approval states remain unchanged.
