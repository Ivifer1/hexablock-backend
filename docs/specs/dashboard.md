# Spec dashboard

Progress is measured by behaviour that is specified, implemented and verified, not by closed tickets.

Current coverage below reflects the narrowed classroom suite selected on 2026-11-30.
UC statuses retain historical specification/delivery records, not renewed approval.
A unit mark covers only the rule in its note, not the complete endpoint or persistence behavior.

| Use case | Linked FR | UC status | Code | Unit | Integration / E2E | Current coverage note |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 Register | FR-001 | Draft | ✓ | — | — | No account/authentication tests retained |
| UC-002 Login | FR-002 | Draft | ✓ | — | — | No authentication tests retained |
| UC-003 Current user | FR-002 | Draft | ✓ | — | — | No authentication tests retained |
| UC-004 Read public level definitions | FR-008, FR-010 | Verified | ✓ | ✓ | — | Use-case results and unsupported/missing-level decisions; no HTTP/Mongo checks |
| UC-005 Manage level definitions | FR-009, FR-010 | Verified | ✓ | ✓ | — | Write decisions with port doubles; no real uniqueness/index/authorization checks |
| UC-006 Bootstrap the first administrator | FR-001, FR-009, NFR-002, NFR-003 | Verified | ✓ | — | — | Historical verification only; no command/database tests retained |
| UC-007 Read API documentation | NFR-001, NFR-002 | Verified | ✓ | — | — | No Swagger/HTTP tests retained |
| UC-008 Retain player progress | FR-003, FR-004, NFR-004 | Verified | ✓ | ✓ | — | Pure domain merge; no Mongo CAS/index/confirmed-write checks |
| UC-009 Read and sync player progress | FR-003, FR-004, NFR-001, NFR-002, NFR-004 | Verified | ✓ | ✓ | — | Model/default/membership/projection decisions with prepared ports |
| UC-010 Submit a score and receive the current personal best | FR-005, NFR-001, NFR-002, NFR-004 | Verified | ✓ | ✓ | — | Model/scope only; active Mongo retention/time/concurrency is not tested |
| UC-011 Read leaderboard | FR-006, FR-007 | Verified | ✓ | ✓ | — | Application scope/ranks; no real Mongo ordering/filtering or HTTP checks |

Status flow: Draft → Reviewed → Approved → Implemented → Verified → Deployed.

## Historical verification snapshot (before suite removal)

- Integrated baseline: `d3c7aa3` on `main`; [CI run 45884701943](https://github.com/Ivifer1/hexablock-backend/actions/runs/45884701943) passed lint, typecheck, unit/architecture tests, integration/E2E tests and build.
- Final #57 candidate checks: 262 unit/architecture and 233 integration/E2E tests; independent HTTP/OpenAPI verification passed 35 tests. These counts describe the recorded candidate, not a live counter.
- The UC-001–UC-003 specifications still say `Draft`. Implementation and passing tests do not grant specification approval; those statuses are intentionally unchanged.
- Diagram synchronization is reported by the maintainer, not independently verified by this snapshot.
- `Verified` does not mean `Deployed`. No production database access, index provisioning or first-administrator execution is claimed.
- `—` means no separate check is recorded in that category, not that the category passed.
