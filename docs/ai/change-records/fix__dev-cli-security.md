# Change record: fix/dev-cli-security

Status: IMPLEMENTED; split-candidate functional verification complete
Date: 2026-12-09

## Scope and authorization
The maintainer requested two PRs for the approved development-tool maintenance (NFR-003/NFR-004).
This first unit updates only Nest CLI; the second updates MongoMemoryServer. Both target main
and must pass their exact-head CI before the separately authorized merge.

## Change and rationale
Pin `@nestjs/cli` from the previously locked 12.0.11 to 12.0.14. Reuse the exact npm-generated
CLI dependency records from the previously verified combined candidate, without resolving newer
versions. Its 29 changed development lock records include required DevKit/schematics updates
and minimatch 11.0.9. No production lock record or other direct declaration changes.
The original CLI/minimatch moderate advisories are removed, but one low advisory remains:
[GHSA-3924-r96c-gp9w](https://github.com/advisories/GHSA-3924-r96c-gp9w), reported against
minimatch and its CLI parent. These are two affected packages from one advisory.
MongoMemoryServer and its vulnerable test-only driver remain unchanged until the second PR;
this first unit does not claim a clean full audit. Production dependencies remain unchanged.

## Architecture and alternatives
No executable source, tests, CI, API, patterns or inward dependency boundaries change.
Existing generic variant registrations are unaffected. Do not apply audit fix --force,
CLI downgrades, overrides or unrelated dependency upgrades. Rollback restores only this CLI
manifest/lock unit and its documentation; it would restore the original moderate advisory range.

## Verification
CLI-only clean installation passed all 240 cases (149 business, 21 architecture, 26 integration,
24 Fit seed and 20 Sort seed), typecheck, lint, build and installed-graph validation. The parent
repeated build; independent verification confirmed this exact 29-record closure and built with
CLI 12.0.14 in an isolated copy. No production lock records, source, tests or CI changed.
The full audit reports two low CLI-chain packages and three critical memory-server-chain
packages still awaiting the second PR; production audit reports zero. This is expected staged
remediation, not a claim that the full audit passes.
Native review of the original combined candidate was explicitly omitted, not approved.
Any assessment of this split candidate is recorded separately; no receipt is claimed.
Risk: item 5 (build tool dependency). No diagram, Atlas or real-user data changes.

## Sources and assistance
- [Nest CLI metadata](https://registry.npmjs.org/@nestjs%2fcli/12.0.14)
- Codex assisted with the maintainer-authorized split and verification; formal spec approval states remain unchanged.
