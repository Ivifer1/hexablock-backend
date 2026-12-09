# Change record: fix/mongoose-security-patch

Status: IMPLEMENTED; main-based functional verification complete
Date: 2026-12-09

## Scope and authorization
The user explicitly approved a scoped Mongoose security patch, then publication and merge with
Ivifer1 through a pull request and green CI. Classroom PR #83 and test-only changes stay unmerged.
No domain/application/source, API contract, database records, or other dependency changes.

## Change and rationale
Raise Mongoose from ^9.12.1 to ^9.12.2, locked at 9.12.2. Both GHSA-25v4-hrwm-qj9f and
GHSA-xfcm-rmv3-crmq identify this version as patched. The previous production npm audit reported
one vulnerable package, including a high-severity advisory. No reachable API exploit was demonstrated.
Use a narrow patch instead of audit fix to preserve the remaining locked dependency graph.

## Architecture and rollback
Infrastructure dependency only; no new types, patterns, inner-layer dependencies, or diagram changes.
Rollback is limited to the Mongoose manifest/lock entry; it would reintroduce the advisory range.

## Verification
Earlier isolated clean install used 9.12.2; production audit returned zero vulnerabilities.
An independent verifier confirmed all 431 installed package versions match the lock and only
Mongoose changed, with offline filter probes passing. Main-based checks passed: 262 unit/architecture, 24 Fit seed, 20 Sort seed, 233 E2E/integration
tests, types, lint, and build. Independent main-based scope/graph check and 13 filter probes passed.
CI is pending publication. Native review is temporarily disabled for this user-authorized closure; no review approval
or receipt is claimed. Risk: item 5 (production dependency).

## AI usage
Codex assisted with the human-authorized patch and verification. Formal spec approval statuses are unchanged.
