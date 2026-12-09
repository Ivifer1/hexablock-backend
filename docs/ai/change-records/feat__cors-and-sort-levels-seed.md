# Change record: feat/cors-and-sort-levels-seed

Status: APPROVED
<!-- Only a human changes this line to "Status: APPROVED" (hooks block the agent from doing it). -->
Author(s): Leonardo Ibarra with Antigravity (Gemini)
Date: 2026-12-03

## Spec and traceability
- Use cases: UC-007 (List public levels), UC-008 (Get level), UC-009 (Create level), UC-004 (Sync player progress)
- Requirements: FR-018, NFR-001, C-003
- Business rules covered: `docs/specs/level-format.md` (Hexa Sort section invariants)

## Problem
When running `hexablock-client` (Expo Web on `localhost:8081`) against `hexablock-backend` (`localhost:3000`), browser requests are blocked because CORS is not enabled in `configureApp`. Additionally, a fresh MongoDB database has no Hexa Sort levels seeded, causing `GET /api/v1/levels?gameId=hexa-sort` to return empty and `PUT /api/v1/progress/hexa-sort` to reject level progress because the `levelId`s do not exist yet.

## Proposed design
1. **CORS (`src/infrastructure/http/configure-app.ts`):** Enable CORS via `app.enableCors({ origin: resolveCorsOrigin(process.env.CORS_ORIGIN) })` (defaults to reflecting the request origin in local development when `CORS_ORIGIN` is unset, or comma-separated allowed origins when configured).
2. **Idempotent Hexa Sort seed (`src/infrastructure/bootstrap/`):**
   - `default-sort-levels.ts`: 10 progressive Hexa Sort level definitions strictly conforming to `docs/specs/level-format.md` (`sort-001`..`sort-010`, `gameId: 'hexa-sort'`, `topology: 'hex-axial'`, semantic `colors: ['tone-1', ...]`, `goal.clearedStacks`, `stackHeight`, `seed`).
   - `seed-sort-levels.command.ts` & `seed-sort-levels.ts`: CLI script (`npm run seed:sort`) that validates every level with `createLevelValidator()`, connects to MongoDB via `readDatabaseUri(env)`, and inserts missing levels idempotently (skipping any `levelId` that already exists).

| Type | Kind | Layer | Responsibility (one sentence) |
| --- | --- | --- | --- |
| `configureApp` | Infrastructure function | Infrastructure | Enables configurable CORS alongside existing prefix, body parser, error filter, and OpenAPI setup. |
| `DEFAULT_SORT_LEVELS` | Seed data | Infrastructure | Defines 10 progressive `hexa-sort` levels conforming to `level-format.md`. |
| `runSeedSortLevels` | Bootstrap command | Infrastructure | Validates and idempotently inserts the 10 `hexa-sort` levels into MongoDB. |

## Clean Architecture
- Dependency directions: `infrastructure/bootstrap` → `adapters/http/levels` + `adapters/persistence/mongo` + `domain/level`. Zero edits to `domain` or `application`.
- No new ports required; reuses `LevelValidator`, `LevelRequestMapper`, and `MongoLevelRepository`.

## SOLID
- **SRP:** `DEFAULT_SORT_LEVELS` holds data, `runSeedSortLevels` orchestrates CLI/DB connection, `LevelValidator` validates invariants.
- **OCP:** Zero edits to domain entities, use cases, or controllers.

## Design patterns
| Pattern | Participants | Problem it solves here | Simpler alternative rejected and why |
| --- | --- | --- | --- |
| Repository | `ILevelRepository` → `MongoLevelRepository` | Persists seeded levels through the same validated mapping as the HTTP API. | Raw `insertMany` bypasses domain invariants and risks malformed documents. |

## Extensibility and infrastructure independence
- Future variants can add their own seed definitions using the same `LevelRequestMapper` + `LevelValidator` pipeline.
- Files NOT changed: `src/domain/**`, `src/application/**`.

## Alternatives considered
- Seeding inside `AppModule.onModuleInit`: rejected to keep server startup side-effect-free and e2e tests isolated (matching `bootstrap:admin`).

## Test plan
| Spec element | Test name (`should_…_when_…`) | Level |
| --- | --- | --- |
| `level-format.md` | `should_validate_all_ten_default_sort_levels_against_level_validator` | Unit |
| Idempotent seed | `should_skip_existing_levels_when_seeding_sort_levels_twice` | Unit |
| CORS | `should_include_cors_headers_when_request_sends_origin` | Unit/HTTP |

## Implementation notes
- Enabled configurable CORS in `src/infrastructure/http/configure-app.ts` (`CORS_ORIGIN` env var, defaulting to reflecting the origin in local dev).
- Added 10 progressive `hexa-sort` levels (`sort-001`..`sort-010`) in `src/infrastructure/bootstrap/default-sort-levels.ts`, idempotent seed runner in `seed-sort-levels.command.ts` + `seed-sort-levels.ts`, and `npm run seed:sort` in `package.json`.

## Verification
- `npm run typecheck`: **PASS** (0 errors).
- `npm run lint`: **PASS** (0 errors; 3 pre-existing warnings).
- `npm test`: **PASS** (24/24 test files, 264/264 tests including `test/architecture/layer-boundaries.spec.ts` and `test/infrastructure/seed-sort-levels.spec.ts`).
- `npm run build`: **PASS**.

## AI usage
Antigravity (Gemini) implemented CORS enablement, the idempotent 10-level Hexa Sort seed command, and unit tests on branch `feat/cors-and-sort-levels-seed`. Human approval in `Status: APPROVED` pending review.

## Authorized corrective follow-up

The user requested the confirmed review fixes: "vamos a hacer esas correcciones pues".
The original approval marker above is unchanged. This is a corrective follow-up, not
a new approval of the original index-management behaviour.

- Keep CORS and the ten level definitions unchanged.
- Remove index reconciliation from the content seed, including automatic model indexing.
  Reuse `MongoLevelWriteReadiness` to require the existing unique level-order index.
- Reject order conflicts and unconfirmed replacements; a concurrent duplicate ID is
  skipped only when the existing record can be confirmed.
- Return a nonzero command result with a safe diagnostic on failures; earlier confirmed
  writes may remain. The seed does not claim transactional all-or-nothing behaviour.
- Keep unchanged successful default/replacement summaries and explicit replacement options.
- Move seed coverage into Mother -> Test API -> clean stories and run it explicitly with
  `npm run test:seed` in CI, independently of business-unit/integration discovery.
- No changes to domain/application production rules, HTTP contracts, CORS, dependencies,
  level definitions or stored project data are authorized or performed by this follow-up.

Risk: items 1 (existing stored levels through explicit replacement), 4 (duplicate/write
confirmation), and 5 (CI test discovery). Independent verification is required.
