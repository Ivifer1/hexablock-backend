# Spec dashboard

Progress is measured by behaviour that is specified, implemented and verified, not by closed tickets.

Coverage inventory reviewed against the current source and test files on 2026-12-12. It includes classroom business cases, friendships, online matches, selected MongoDB/HTTP integration and retained authentication-admission regressions. This is a documentation reconciliation, not a new test run.
UC statuses retain historical specification/delivery records, not renewed approval.
A unit mark covers only the rule in its note, not the complete endpoint or persistence behavior.

| Use case | Linked FR | UC status | Code | Unit | Integration / E2E | Current coverage note |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 Register | FR-001 | Draft | ✓ | — | selected | Selected registration-backed HTTP flows and admission limits; not exhaustive authentication coverage |
| UC-002 Login | FR-002 | Draft | ✓ | — | selected | Selected admission limits; no exhaustive JWT/current-user contract suite |
| UC-003 Current user | FR-002 | Draft | ✓ | — | — | Selected admission limits; no exhaustive JWT/current-user contract suite |
| UC-004 Read public level definitions | FR-008, FR-010 | Verified | ✓ | ✓ | selected | Use-case decisions, selected public HTTP reads and Mongo level round-trip |
| UC-005 Manage level definitions | FR-009, FR-010 | Verified | ✓ | ✓ | selected | Write decisions, duplicate-index protection and selected HTTP authorization failures |
| UC-006 Bootstrap the first administrator | FR-001, FR-009, NFR-002, NFR-003 | Verified | ✓ | — | — | Historical verification only; no command/database tests retained |
| UC-007 Read API documentation | NFR-001, NFR-002 | Verified | ✓ | — | selected | Online integration inspects the generated match OpenAPI paths; not exhaustive API documentation coverage |
| UC-008 Retain player progress | FR-003, FR-004, NFR-004 | Verified | ✓ | ✓ | selected | Domain merge and selected Mongo retention/separation; not exhaustive CAS/unconfirmed-write failures |
| UC-009 Read and sync player progress | FR-003, FR-004, NFR-001, NFR-002, NFR-004 | Verified | ✓ | ✓ | selected | Business decisions plus all five variants through HTTP save/read/list and player isolation |
| UC-010 Submit a score and receive the current personal best | FR-005, NFR-001, NFR-002, NFR-004 | Verified | ✓ | ✓ | selected | Model/scope, real Mongo best retention and HTTP score/ranking flow; not exhaustive concurrency faults |
| UC-011 Read leaderboard | FR-006, FR-007 | Verified | ✓ | ✓ | selected | Application ranks plus selected real Mongo ordering/filtering and HTTP ranking flow |
| [UC-012 Manage friend invitations](use-cases/UC-012-manage-friend-invitations.md) | FR-011 | Draft | ✓ | selected | selected | Invitation/access decisions and selected authenticated friendship HTTP flows |
| [UC-013 Friends leaderboard](use-cases/UC-013-read-friends-leaderboard.md) | FR-006, FR-007, FR-012 | Draft | ✓ | selected | selected | Accepted-friend audience selection, requester inclusion and selected HTTP ranking flows |
| [Online Sort extension](online-matches.md) | Extension; not a new course FR | PROPOSED | ✓ | selected | selected | Match results/timing, admission, competing reports, snapshots and selected HTTP/Mongo boundaries |

Status flow: Draft → Reviewed → Approved → Implemented → Verified → Deployed.

## Current evidence and specification gaps

- Business cases: [test catalogue](../../test/README.md), [friendship use cases](../../test/application/friends.use-cases.spec.ts), [friends audience](../../test/application/friends-leaderboard.use-case.spec.ts), [match domain](../../test/domain/matches/match.spec.ts), [match admission](../../test/application/matches/create-match.spec.ts) and [racing reports](../../test/application/matches/racing-reports.spec.ts).
- Separate boundary checks: [friends E2E](../../test/friends.e2e-spec.ts), [online HTTP/Mongo/OpenAPI](../../test/integration/matches/matches.spec.ts) and [authentication admission](../../test/auth-limits.e2e-spec.ts). File presence is not a new successful execution or deployment claim.
- UC-012 and UC-013 remain `Draft`; the online proposal remains `PROPOSED`. Do not infer approval from implemented code.
- UC-012 restricts declining to pending invitations, but the current decline use case checks the recipient without a separate pending-state condition. UC-013 describes an `audience` response field, but the current HTTP response omits it. These specification/implementation differences remain open; this documentation update does not resolve them by changing code or approving a rule.
- The online proposal predates optional board snapshots. The central [API contract](api-contract.md) describes their current transport shape; no proposal status was changed.

## Historical verification snapshot (before suite removal)

- Integrated baseline: `d3c7aa3` on `main`; [CI run 45884701943](https://github.com/Ivifer1/hexablock-backend/actions/runs/45884701943) passed lint, typecheck, unit/architecture tests, integration/E2E tests and build.
- Final #57 candidate checks: 262 unit/architecture and 233 integration/E2E tests; independent HTTP/OpenAPI verification passed 35 tests. These counts describe the recorded candidate, not a live counter.
- The UC-001–UC-003 specifications still say `Draft`. Implementation and passing tests do not grant specification approval; those statuses are intentionally unchanged.
- Diagram synchronization is reported by the maintainer, not independently verified by this snapshot.
- `Verified` does not mean `Deployed`. No production database access, index provisioning or first-administrator execution is claimed.
- `—` means no separate check is recorded in that category, not that the category passed.
