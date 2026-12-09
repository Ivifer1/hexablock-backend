# Change record: feat/hexa-fit-levels-seed

Status: APPROVED
<!-- Only a human changes this line to "Status: APPROVED" (hooks block the agent from doing it). -->
Author(s): Team with Antigravity (Gemini 4 Neon)
Date: 2026-12-08

## Spec and traceability
- Use cases: UC-004, UC-005
- Requirements: FR-002, FR-003, NFR-001, C-001, C-002, C-003 (client: FR-008, FR-012, FR-013, FR-029)
- Business rules covered: `docs/specs/level-format.md` (common part rules 1–8; Hexa Fit section rules 1–4)

## Problem
`hexablock-backend` already supports `hexa-fit` in `GameCatalog` (`LevelProgressModel(Count.of(3))`, `ranking: 'level'`), `HexaFitSection`, `HexaFitSectionValidator`, and `HexaFitSectionMapper`. However, there is no idempotent seed script for the 15 progressive Hexa Fit levels (`fit-001`..`fit-015`), so fresh databases serve an empty list for `GET /api/v1/levels?gameId=hexa-fit` and clients cannot sync level completions against real backend level IDs.

## Proposed design
Add an idempotent Hexa Fit level seed command in `src/infrastructure/bootstrap/`, following the exact Clean Architecture composition pattern already established by `bootstrap-first-admin` and `seed-sort-levels`, without modifying any domain or application use cases.

### New and modified types

| Type | Kind | Layer | Responsibility (one sentence) |
| --- | --- | --- | --- |
| `buildDefaultFitLevels` | Pure builder function | Infrastructure (`bootstrap`) | Constructs the 15 hand-designed, mathematically solvable `Level` aggregates (`fit-001`..`fit-015`) with `HexaFitSection` matching the client's `HEXA_FIT_LEVELS`. |
| `seedFitLevelsIdempotently` / `runSeedFitLevels` | Bootstrap command | Infrastructure (`bootstrap`) | Validates every level with `LevelValidator` (`HexaFitSectionValidator`), inserts missing levels idempotently (or replaces when `SEED_REPLACE=true`), and prints a summary. |
| `seed-fit-levels.ts` | CLI entrypoint | Infrastructure (`bootstrap`) | Invokes `runSeedFitLevels(process.env, io)` for `npm run seed:fit`. |
| `package.json` | Script wiring | Infrastructure | Adds `"seed:fit": "node dist/infrastructure/bootstrap/seed-fit-levels.js"` (and `tsx` dev equivalent if used). |

## Clean Architecture
- **Dependency directions:** `infrastructure/bootstrap (seed-fit-levels.command.ts, default-fit-levels.ts)` → `application/ports (ILevelRepository)` & `domain/level (Level, BoardDefinition, HexaFitSection, LevelValidator)`. Zero changes to `domain` or `application`.
- **Ports reused:** `ILevelRepository`, wired via `createLevelRepository` and `createLevelValidator` in `infrastructure/levels/`.
- **Composition root:** Standalone bootstrap entrypoint in `src/infrastructure/bootstrap/seed-fit-levels.ts`.

## SOLID
- **SRP:** `default-fit-levels.ts` owns only the 15 level definitions; `seed-fit-levels.command.ts` owns only idempotent seeding and CLI I/O.
- **OCP:** Zero edits to `LevelValidator`, `HexaFitSectionValidator`, `CreateLevelUseCase`, `ListLevelsUseCase`, or `ProgressModule`.
- **DIP:** `seedFitLevelsIdempotently` depends on the `ILevelRepository` port and `LevelValidator` abstraction, allowing pure unit testing with an in-memory repository double.

## Design patterns
| Pattern | Participants (role → class) | Problem it solves here | Simpler alternative rejected and why |
| --- | --- | --- | --- |
| Strategy | `ILevelSectionValidator` → `HexaFitSectionValidator` (existing) | Validates every seeded Fit level against all domain invariants before persistence. | Inserting raw Mongo JSON documents could bypass domain invariants and corrupt levels. |
| Repository | `ILevelRepository` → `MongoLevelRepository` / in-memory fake | Decouples seeding logic from MongoDB for fast unit tests. | Direct Mongoose queries inside the seed loop would require a live DB for every test. |

## Extensibility and infrastructure independence
- **To seed another variant:** Add a `default-<variant>-levels.ts` and invoke the same idempotent seeding flow against `ILevelRepository` + `LevelValidator`.
- **Files that will NOT change:** `src/domain/**`, `src/application/**`, `src/adapters/**`.
- **Infrastructure independence:** Swapping MongoDB for another `ILevelRepository` implementation requires zero changes to `default-fit-levels.ts` or the seeding logic.

## Alternatives considered
1. **Manual admin POST calls via curl/Swagger for 15 levels:** Rejected because it is error-prone and non-repeatable across environments (local, staging, Render). An idempotent CLI seed guarantees reproducible environments and automated validation via `HexaFitSectionValidator`.

## Test plan
| Spec element (flow / BR) | Test name (`should_…_when_…`) | Level |
| --- | --- | --- |
| `level-format.md` (Fit rules 1–4) | `should_validate_all_fifteen_default_fit_levels_against_level_validator` | Unit |
| Idempotent seeding | `should_insert_missing_fit_levels_and_skip_existing_ones_when_run_twice` | Unit |
| Replace mode | `should_replace_existing_fit_levels_when_replace_existing_option_is_enabled` | Unit |
| Missing `MONGODB_URI` | `should_return_exit_code_2_and_error_message_when_database_uri_is_missing` | Unit |

## Open questions for the team
- Confirm whether `fit-001`..`fit-015` should be seeded with `npm run seed:fit` (matching `npm run seed:sort` on `feat/cors-and-sort-levels-seed`).
- Once approved, please reply confirming approval (or set `Status: APPROVED` in this file) so we can proceed to TDD tests → implementation → verification → `AI_USAGE.md` → PR.

## Implementation notes
Implemented the idempotent Hexa Fit level seed command on branch `feat/hexa-fit-levels-seed` without modifying any `domain`, `application`, or `adapters` files:
- `src/infrastructure/bootstrap/default-fit-levels.ts` (`buildDefaultFitLevels`): constructs all 15 hand-designed, partition-verified progressive levels (`fit-001`..`fit-015`) aligned 1:1 with `hexablock-client`.
- `src/infrastructure/bootstrap/seed-fit-levels.command.ts` (`seedFitLevelsIdempotently`, `runSeedFitLevels`): validates every level through `LevelValidator` (`HexaFitSectionValidator`), inserts missing levels idempotently, and supports `SEED_REPLACE=true`.
- `src/infrastructure/bootstrap/seed-fit-levels.ts` and `package.json` (`npm run seed:fit`).

## Verification
- `npm run typecheck`: **PASS** (0 errors).
- `npm run lint`: **PASS** (0 errors, 3 pre-existing warnings).
- `npm test`: **PASS** (24/24 test files, 266/266 tests including `test/infrastructure/seed-fit-levels.spec.ts` validating all 15 levels against `HexaFitSectionValidator`, idempotency, replace mode, and missing `MONGODB_URI` handling, plus `test/architecture/layer-boundaries.spec.ts`).

## AI usage
_(pending)_ Tool and model, main prompts, what the AI produced, what the team changed, lessons. Feeds AI_USAGE.md.

## Authorized corrective follow-up

The user accepted applying the same protections as the reviewed Sort correction:
"dale, hagamoslo". The original approval marker above remains unchanged.

- Remove index reconciliation and automatic model indexing/collection creation.
- Reuse `MongoLevelWriteReadiness` to check the existing unique level-order index.
- Reject occupied orders and unconfirmed replacements instead of reporting success.
- Skip concurrent duplicate IDs only after confirming the existing record.
- Keep successful summaries, missing-configuration exit code and explicit replacement
  through `SEED_REPLACE` unchanged. The existing CLI does not add a new replacement flag.
- Return exit code 1 with a safe diagnostic on failure; earlier writes may remain.
- Preserve the original four scenarios and add failure/index regressions using
  Object Mother -> Test API -> clean Given/When/Then stories.
- Run `npm run test:seed:fit` explicitly in CI, separately from the Sort and classroom
  runners; do not add database/network access to business-unit scenarios.
- No level definitions, public HTTP contracts, domain/application production rules,
  dependency versions, lockfile, shared data or deployment settings are changed.

Risk: items 1 (existing levels through explicit replacement), 4 (write confirmation)
and 5 (CI test selection). Independent verification is required before delivery.
