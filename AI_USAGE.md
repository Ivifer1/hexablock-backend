# AI Usage

This record describes assistance used for the backend and the human decisions and checks applied to the resulting work. Dates identify recorded task sessions, not deployment dates.

## Tools

| Tool | Model | Role in Team Workflow |
| --- | --- | --- |
| Codex (OpenAI) | Session model (not inferred where unrecorded) / GPT-6.1 Sol | Specifications, design proposals, domain/application/adapter implementation, business-rule test catalogue, independent Swagger/test verification, and documentation closeout |
| Antigravity (Google) | Gemini 4 Neon | Backend–client integration (`feat/cors-and-sort-levels-seed`), live opponent board snapshots (`feat/online-sort-live-board`), AOP & DIP hardening (`refactor/backend-aop-dip`), polymorphic `IRankingScopePolicy` & Auth Testing API (`refactor/p1-p2-backend-ocp-tests`), and final README alignment |

*Human review:* Ivifer1 and Leonardo Ibarra approved the use cases, design decisions and changes described below. Automated checks and independent review do not replace that responsibility.

## Task Log

Requests below are English summaries of the authorized work, not a verbatim prompt transcript. Results and human evaluation are recorded separately; this table is not a live PR or deployment tracker.

| Date | Task & Tool | Request summary | Assistance and result | Team modifications, verification & lessons learned |
| --- | --- | --- | --- | --- |
| 2026-10-31 | Backend project scaffold | Set up the backend: NestJS + TypeScript, four Clean Architecture layers, a lint rule that blocks inner layers from importing outer layers, and CI | NestJS 12 base project, `src/` layer folders with READMEs, oxlint `no-restricted-imports` overrides per layer, architecture test, `GET /health` endpoint with e2e test, GitHub Actions workflow | Pending team review in the PR. Test sample files use the imported binding because oxlint reports a re-exported import twice; `@nestjs/mau` deploy dependency removed |
| 2026-11-10 | MongoDB connection and in-memory test database (#15) | Let's start with the MongoDB connection | Design proposal (change record), `readDatabaseUri` config function, `DatabaseModule` with `MongooseModule.forRootAsync`, `.env` loading in `main.ts`, Vitest global setup for `mongodb-memory-server`, unit and e2e tests | Proposal reviewed and approved by Ivifer1 before any code; team chose Mongoose in ADR-0001 |
| 2026-11-11 | User entity and repository (#16) | Let's continue with what is left | Design proposal (change record) from the class diagram, `User` model with `UserId`/`Username`/`PasswordHash`/`Role` dataTypes, generic `Optional<T>`, `DomainError` with `ErrorCode`, `IUserRepository` port, `MongoUserRepository` with mapper and schema, unit and integration tests | Proposal reviewed and approved by Ivifer1 before any code; `User.create` receives id and date (differs from the diagram) to keep the domain deterministic |
| 2026-11-11 | Register endpoint (#17, UC-001) | Yes, let's continue with #17 | Use case spec UC-001, design proposal, `RegisterUseCase`, ports `IPasswordHasher`/`IClock`/`ITokenIssuer`, scrypt and JWT adapters, `AuthController`, error filter for 400/409, `/api/v1` prefix, unit, integration and e2e tests | Proposal and the new `@nestjs/jwt` dependency approved by Ivifer1 before any code; the token issuer was pulled forward from #18 so register meets the API contract |
| 2026-11-11 | Login endpoint (#18, UC-002) | Yes (continue with #18) | Use case spec UC-002, design proposal, `LoginUseCase`, `IPasswordHasher.verify` with constant-time comparison and the cost read from the stored hash, `POST /api/v1/auth/login`, 401 row in the error filter, one database per e2e test file, unit and e2e tests | Proposal approved by Ivifer1 before any code; Ivifer1 chose to update diagram tab B4 to the code (no DTO classes until Swagger, #21) |
| 2026-11-12 | JWT guard and current user (#19, UC-003) | Yes, that order, start with #19 | Use case spec UC-003, design proposal, `JwtAuthGuard`, `@CurrentUser()`, `JwtTokenIssuer.verify` (HS256 only), `GetCurrentUserUseCase`, `GET /api/v1/auth/me`, 401 row in the error filter, unit and e2e tests | Proposal approved by Ivifer1 before any code, including three changes to the class diagram; `RolesGuard` postponed to the levels endpoints |
| 2026-11-12 | Consistent HTTP error format (#20) | Let's close #20 | Design proposal, `ErrorResponse`/`FieldError` types, `path` without query string, unit tests of the error filter for every status code, 404 e2e test | Proposal approved by Ivifer1 before any code, including renaming the diagram's `ErrorResponseDto` to `ErrorResponse` |
| 2026-11-18 | Common level domain (#28, FR-010) | Start reusable level validation while preserving dataTypes | Typed level models and section contract, topology strategy and shared connectivity validation, content-equality registries, behavior tests and isolated rule-breaking probes | Ivifer1 manually approved the proposal before source edits; production square support deferred; existing unit/e2e, typecheck, lint and build passed |
| 2026-11-18 | Coordinate validation follow-up (#28) | Reproduce and correct sparse coordinates and unsafe integers | Regression tests before the fix; dense defensive copy validated with safe integers; shared translation validation | User authorized both corrections; method signatures and geometry independence preserved; 184 unit/architecture and 25 e2e/integration tests pass, along with typecheck, lint and build; both isolated mutation probes detected |
| 2026-11-19 | Per-variant level section validation (#29, FR-010) | Approve and start Fit and Sort validation | Codex drafted the proposal, implemented the topology-aware Fit and geometry-independent Sort strategies, and tested the approved rules | Ivifer1 confirmed duplicate color rejection and allowed zero to two star thresholds before manually approving the proposal |
| 2026-11-20 | Level repository (#30, FR-010) | Approve persistence design without coupling domain to MongoDB | Implemented the repository port, Mongo adapter, typed section mappers, unique indexes and integration tests | Human approved boundary-only conversions and separate create/replace semantics; endpoints remain out of scope |
| 2026-11-21 | Public level reads (#31, UC-004) | Approve and implement the documented public level reads | Drafted the use case and proposal, added read-only HTTP wiring and shared section encoding, and verified behavior with E2E, compatibility and isolated mutation probes | Ivifer1 confirmed the response rules and manually approved the use case and design before source edits |
| 2026-11-21 | Admin level writes (#32, UC-005) | Implement the approved admin routes and return 409 when order is occupied | Drafted the design and implemented role reload, request decoding, write readiness and tests; verified regression and mutation checks | Ivifer1 confirmed occupied-order semantics and manually approved both documents before source edits |
| 2026-11-21 | First administrator bootstrap (#33, UC-006) | Implement the approved first-administrator setup without accessing a real database | Design, insert-only CLI, concurrent and failure regression tests, and isolated mutation checks | Ivifer1 approved the case and proposal before implementation; verifier exercised the compiled command against isolated MongoDB only |
| 2026-11-22 | Harness benchmark and 3-Gate quality protocol | Integrate reference repo best practices (Arrow Maze, Nodus) into backend harness | Added 3-gate checklists (`pre_implementation`, `post_implementation`, `pre_commit`), testing architecture with In-Memory Fakes (`Map`), pan/zoom class diagram viewer, and Layer 4 repository placement rules | Team mandated zero network/DB in unit tests and strict human approval gate before editing `src/**`. |
| 2026-11-23 | Swagger documentation (#21, UC-007) | Continue with Swagger and leave #32 and #33 unchanged | Codex (active model not shown) drafted the specification, wrote opt-in Swagger configuration and HTTP metadata, and tested the compiled API; GPT-6.1 Sol independently probed the candidate | Ivifer1 approved the specification and design. A false test assumption about the disabled route response body was removed to match existing HTTP behavior. Dependency inspection found installation analytics; project-level opt-out was applied and verified offline. |
| 2026-11-24 | OpenAPI for admin level writes (#32, UC-007) | Begin the approved local Swagger follow-up | Codex added adapter-only OpenAPI metadata and contract tests; a separate test-design handoff checked the body-parser seam against the existing HTTP stack | Ivifer1 approved the design. A local HTTP probe confirmed 413 for POST and PUT before the status was documented. No authorization or persistence behavior changed. |
| 2026-11-25 | Progress persistence (#54, UC-008) | Begin #54 after closing #33 | Drafted the approved proposal, implemented value-based domain merge and revision-guarded Mongo storage, and ran isolated verification | Independent review identified an unfinished index could look ready. The in-memory repro confirmed the problem and the named-index hint rejected it before writing. |
| 2026-11-25 | Authenticated progress API (#55, UC-009) | Prepare the use case, preserve dates on no-op syncs, and implement approved routes | Drafted and implemented the approved design with unit/integration/E2E checks and independent review | Ivifer1 approved the use case, API details and design; exact old HTTP and OpenAPI behavior was compared on compiled local servers. |
| 2026-11-26 | Personal-best score submission (#56, UC-010) | Continue the approved score feature on the integrated progress API | Implemented personal-best persistence, authenticated submissions, exact JSON number validation, shared variant capabilities, OpenAPI and regression tests | Ivifer1 approved the use case and design. Storage and HTTP reviews were approved and acknowledged; 257 unit/architecture and 203 integration/E2E tests passed. Diagram synchronization was confirmed by Ivifer1; no live database was used. |
| 2026-11-26 | Authenticated leaderboard (#57, UC-011) | Read shared rankings by variant or level with a valid session | Implemented bounded Mongo reads, public username projection, competition ranks, authenticated HTTP validation and OpenAPI | Ivifer1 approved the use case, authenticated access and exact-tie ranks (1, 1, 3). Mongo and HTTP reviews were approved and acknowledged; 262 unit/architecture and 233 integration/E2E tests passed. Independent HTTP/OpenAPI verification passed 35 tests. Diagram synchronization was confirmed by Ivifer1; no live database was used. |
| 2026-11-26 | Backend documentation reconciliation | Update README, layer guides and stale specification references while preserving approval boundaries | Reconciled startup/auth examples, layer responsibilities, verification dashboard, requirements, entity glossary and implemented extension points; recorded ADR/spec approval distinctions | Ivifer1 requested these documentation changes and decided to keep additional custom AOP in the client. Source was inspected; structural/link checks were used instead of claiming new runtime verification. Historical change records and formal Draft/Proposed statuses were preserved. |
| 2026-11-30 | Classroom business-rule tests | Adapt business tests to Object Mother -> Test API -> clean stories; defer integration | Subject-focused Mothers and Test APIs for levels, progress, scores, ranking and level operations; observable rule scenarios and isolated verification | Production, integration/E2E, runners and dependencies unchanged; persistence-only score-retention coverage explicitly deferred |
| 2026-11-30 | Business-only test scope | Keep only adapted business/application rules and remove technical, integration and E2E tests | Removed 34 non-selected suites and obsolete setup/runner references; retained clean domain/application stories and documented coverage losses | Explicitly authorized removal; production and dependencies unchanged; local checks and CI-selection verification recorded separately |
| 2026-12-03 | Configurable CORS and idempotent Hexa Sort seed (`feat/cors-and-sort-levels-seed`, Antigravity / Gemini 4 Neon) | Align backend with mobile/web client by enabling configurable CORS, seeding 10 Hexa Sort levels conforming to `level-format.md`, and provisioning required MongoDB indexes | Added `CORS_ORIGIN`-configurable `app.enableCors` in `configure-app.ts`, added `default-sort-levels.ts` (`sort-001`..`sort-010`), `seed-sort-levels.command.ts` (`npm run seed:sort` loading `.env` and running `syncIndexes()` on `levels`, `progress`, and `personal_bests`), and unit tests in `seed-sort-levels.spec.ts` | Leonardo approved `feat__cors-and-sort-levels-seed.md` (`Status: APPROVED`). Live phone testing caught `MongoServerError: ns does not exist: hexablock.progress` because `ProgressSchema` and `PersonalBestSchema` intentionally disable `autoCreate`/`autoIndex`; fixed by provisioning their indexes inside `seed-sort-levels.command.ts`. Verified `typecheck`, `oxlint`, 24/24 test suites (264 tests), `nest build`, and live client sync. |
| 2026-12-05 | Progressive difficulty & carved board holes in Hexa Sort seeds (`feat/cors-and-sort-levels-seed`, Antigravity / Gemini 4 Neon) | Synchronize the 10 seeded Hexa Sort levels with the client's progressive difficulty (carved holes, stack goals, color count, and stack height bounds) and support replacing existing seeded documents | Updated `default-sort-levels.ts` so `sort-001`..`sort-010` carve progressive holes from the radius-2 hex grid (19 down to 14 cells) and match client goals/colors/heights; added opt-in `--replace` / `SEED_REPLACE=true` support in `seed-sort-levels.command.ts` and `seed-sort-levels.ts` while keeping default seeding idempotent; added regression tests in `seed-sort-levels.spec.ts` | Leonardo caught that client-side difficulty holes disappeared when connected to the deployed backend because backend seeds still served uncarved 19-cell boards, and requested updating the backend seeds to remain the single source of truth. Verified with Vitest (`seed-sort-levels.spec.ts`), `oxlint`, `typecheck`, and `nest build`. |
| 2026-12-13 | Phase 1 Backend OCP: polymorphic `IRankingScopePolicy` & `gameId` immutability guard on level replace (`refactor/p1-p2-backend-ocp-tests`, Antigravity / Gemini 4 Neon) | Eliminate duplicated `if (kind === 'game')` ranking scope conditionals in `SubmitScoreUseCase` and `QueryLeaderboardUseCase` via polymorphic `IRankingScopePolicy` strategies, and prevent `MongoLevelRepository.replace()` from mutating `gameId` on `PUT` | Created `IRankingScopePolicy`, `GameWideRankingScopePolicy`, `PerLevelRankingScopePolicy`, and `RankingScopeViolationError` in `src/application/ranking/ranking-scope-policy.ts`; updated `GameCatalog`/`IGameRankingCatalog` (`rankingPolicyFor`) and wired policies in `ProgressModule`; refactored `SubmitScoreUseCase` and `QueryLeaderboardUseCase` to dispatch polymorphically without `if (kind === 'game')`; guarded `MongoLevelRepository.replace()` filter with `{ _id: document._id, gameId: document.gameId }`; added polymorphic unit test (`ranking-scope-policy.spec.ts`) and MongoDB integration test (`level-persistence.spec.ts`) | Verified `oxlint` (0 warnings, 0 errors), `tsc --noEmit` (0 errors), `test:architecture` (21/21), unit `npm test` (24/24 files), and `test:integration` (10/10 files, 43/43 tests). Initial integration test used a `HexaFitSection` under `hexa-sort`, caught by `LevelValidator` (`WRONG_LEVEL_SECTION`) before reaching Mongo; updated to a valid `HexaSortSection` level sharing the same ID so the repository guard itself is verified end-to-end. |
| 2026-12-13 | Phase 2 Backend Testing AAA: Auth Testing API unit suite, `PersonalBestTestAPI`/`ScoreMother` cleanup & `Progress` technical separation (`refactor/p1-p2-backend-ocp-tests`, Antigravity / Gemini 4 Neon) | Clean up `PersonalBestTestAPI` (parameterless `whenScoreIsCreated`, remove dead methods and default `original` coupling), decouple `ScoreMother` from `SubmitScoreInput` DTO and remove mutation of `LevelMother.singleCellFit()`, move `Reflect.set` check out of `ProgressTestAPI` into `test/technical/domain-values/`, normalize 4 match test names with `_when_`, and add Clean Test + Testing API + Object Mother unit suite for `RegisterUseCase`, `LoginUseCase`, and `GetCurrentUserUseCase` | Refactored `PersonalBestTestAPI` (`givenCandidateScore(value).whenScoreIsCreated()`, removed dead methods and implicit `original` default); decoupled `ScoreMother` via structural `ScoreAttemptFixture` without mutating `LevelMother.singleCellFit()`; relocated `Reflect.set` immutability contract to `test/technical/domain-values/progress-immutability.spec.ts`; normalized 4 tests in `test/domain/matches/match.spec.ts`; created `AuthMother`, `AuthTestAPI` (pure In-Memory Fakes for `IUserRepository`, `IPasswordHasher`, `IClock`, `ITokenIssuer`), and 8 Clean Tests in `test/application/auth/auth.use-cases.spec.ts` covering UC-001..UC-003 (including constant-time dummy hash BR-002-2 and concurrent duplicate-save rejection) | Verified `oxlint --type-aware` (0 warnings, 0 errors on 258 files), `tsc --noEmit` (0 errors), `test:architecture` (21/21), `npm test` (26/26 files, 229/229 tests), and `test:integration` (10/10 files, 43/43 tests). |
| 2026-12-13 | Final README, `EXTENSIBILITY.md` & `AI_USAGE.md` alignment (`docs/final-readme-and-ai-usage` → `main`, Antigravity / Gemini 4 Neon) | Synchronize root `README.md`, `docs/EXTENSIBILITY.md`, and `AI_USAGE.md` with merged PRs #132 and #133 without altering diagram files | Updated `README.md` and `docs/EXTENSIBILITY.md` to document `LoggingTimingUseCaseDecorator`, `IUseCaseLogger`, `StructuredUseCaseLogger`, `ITokenVerifier`, polymorphic `IRankingScopePolicy` (`GameWideRankingScopePolicy` / `PerLevelRankingScopePolicy`), representative GoF snippets, and local Swagger/OpenAPI URLs (`/docs`, `/docs-json`); restructured `AI_USAGE.md` into the 3 required `##` sections with updated English Critical Evaluation | Human review guided the Critical Evaluation wording (100% AI-assisted coding with collaborative design proposals reviewed/approved by the team) and reserved diagram updates for teammates to push to the same PR. Verified 0 broken local links, `oxlint` (0 warnings/errors), `tsc --noEmit`, `test:architecture` (21/21), and `npm test` (27/27 files, 231/231 tests). |

### Detailed Session Logs

#### Testing harness policy update (2026-11-28)

- Request: align both team harnesses with the classroom four pillars and three-layer test architecture, without duplicating existing rules.
- Assistance: revised testing policy and agent references; added Testing API/Builder, Object Mothers, Given/When/Then and unit I/O boundaries.
- Scope: instruction files only; existing tests, production, runner configuration and dependencies are unchanged.
- Validation: structural readback and template/copy consistency checks; human review and publication remain pending.

#### Fit seed safety follow-up

- Human request: apply the same confirmed seed-safety protections used for Sort,
  without merging, deploying or loading shared data.
- Production changes remain in the Fit bootstrap command and reuse the existing
  repository and level-write readiness check. Level data and domain/application
  production rules are unchanged.
- Disable implicit index management, reject occupied orders and unconfirmed writes,
  and confirm concurrent duplicate IDs before treating them as existing levels.
- Preserve the original four scenarios through focused Mother/Test API stories;
  use a separate Fit seed runner so future Sort/classroom integration keeps them selected.
- Observed RED before the production fix: 12 failed and 8 passed targeted assertions.
  Verification outcomes are reported separately, not inferred from test presence.

#### Sort seed safety follow-up

- Human request: apply the confirmed PR #92 review corrections without publishing or merging.
- Changes: remove implicit index administration; require the existing level-order index;
  reject occupied orders and unconfirmed replacements; confirm concurrent duplicate IDs.
- Tests: move the four original seed scenarios into focused Mother/Test API stories;
  add regression cases and a dedicated runner with disposable MongoDB checks in CI.
- Evidence: the original command failed six targeted assertions before the production fix;
  runtime verification results are reported separately rather than inferred from test presence.
- The original PR's index provisioning is historical behaviour; this follow-up deliberately
  removes it from the content seed and requires separately reviewed index preparation.

#### Hexa Fit levels seed (2026-12-08)

- **Branch:** `feat/hexa-fit-levels-seed` (change record: `docs/ai/change-records/feat__hexa-fit-levels-seed.md`).
- **Tool & model:** Antigravity (Gemini 4 Neon).
- **Request & human approval:** Add idempotent seed for the 15 progressive Hexa Fit levels (`fit-001`..`fit-015`) aligned with `hexablock-client` while keeping domain, application, and adapters untouched (OCP). Human approved the `PROPOSED` change record before implementation.
- **What AI produced:** `default-fit-levels.ts`, `seed-fit-levels.command.ts`, `seed-fit-levels.ts`, `npm run seed:fit` script, and isolated unit tests in `test/infrastructure/seed-fit-levels.spec.ts`.
- **Validation:** `npm run typecheck` (0 errors), `npm run lint` (0 errors), and `npm test` (24/24 files, 266/266 tests passing, including `HexaFitSectionValidator` verification of all 15 levels and `layer-boundaries.spec.ts`). No live database was modified.

#### Audit remediation: uniform `IUseCase`, oxlint warnings & test hygiene (2026-12-08)

- **Branch:** `feat/hexa-fit-levels-seed`.
- **Tool & model:** Antigravity (Gemini 4 Neon).
- **Request & scope:** Address external audit findings for `levels`, `progress`, and `auth` use-case uniformity, `oxlint` `unbound-method` warnings, and test naming/AAA comments while keeping Leaderboard, Scores, Diagrams, and Hexa Sort seeds untouched.
- **What AI produced:** Made all `levels` (`CreateLevelUseCase`, `DeleteLevelUseCase`, `GetLevelUseCase`, `ListLevelsUseCase`, `ReplaceLevelUseCase`) and `progress` (`ListPlayerProgressUseCase`, `GetGameProgressUseCase` with `GetGameProgressInput`, `SyncPlayerProgressUseCase`) use cases implement `IUseCase<TInput, TOutput>` consistently alongside `auth`; updated `ProgressController.get` for `GetGameProgressInput`; resolved all 3 `unbound-method` warnings in `mongo-progress.repository.ts` and `bootstrap-first-admin.e2e-spec.ts`; aligned `_when_` test names and AAA comments in `scrypt-password-hasher.spec.ts`, `seed-fit-levels.spec.ts`, and `progress-json-numbers.spec.ts`.
- **Validation:** `npm run typecheck` (0 errors), `npm run lint` (`0 warnings and 0 errors` on 186 files), and `npm test` (`24/24` files, `266/266` tests passing, including `layer-boundaries.spec.ts`).


#### Friends Invitations & Generic Friends Leaderboard (2026-12-10)

- **Branch:** `feat/friends-leaderboard` (change record: `docs/ai/change-records/feat__friends-leaderboard.md`).
- **Tool & model:** Antigravity (Gemini 4 Neon).
- **Request & human approval / scope:** Implement friend invitations and a generic friends leaderboard across all registered game variants (easy to extend via `GameCatalog` and `LeaderboardAudienceRegistry`), plus CORS support for localhost web testing. Spec and design proposal (`Status: PROPOSED`) were reviewed and approved by the human before editing `src/`.
- **What AI produced:** `Friendship` aggregate (`src/domain/friendship/`), `IFriendshipRepository` port, four friendship use cases (`SendFriendInvitationUseCase`, `RespondFriendInvitationUseCase`, `ListFriendsUseCase`, `RemoveFriendUseCase`), Open/Closed `ILeaderboardAudiencePolicy` strategy + `LeaderboardAudienceRegistry` (`GlobalAudiencePolicy`, `FriendsAudiencePolicy`), `FriendsController` & `MongoFriendshipRepository`, `audience=friends|global` support on `LeaderboardController` & `MongoLeaderboardQuery`, `hexa-relic` registration in `GameCatalog`, configurable CORS in `configure-app.ts`, specs (`UC-012`, `UC-013`), and AAA unit + E2E tests (`test/application/friends*.spec.ts`, `test/friends.e2e-spec.ts`).
- **Validation:** `npm run typecheck` (0 errors), `npm run lint` (`0 warnings and 0 errors` on 204 files), `npm test` (`26/26` files, `280/280` tests passing including `layer-boundaries.spec.ts`), and `npm run test:e2e` (`test/leaderboard.e2e-spec.ts` `23/23` + `test/friends.e2e-spec.ts` `2/2` passing against `mongodb-memory-server`).
#### Mongoose security patch (2026-12-09)

- Request: scoped Mongoose update, then explicitly authorized publication and merge after green CI.
- Tool: Codex. Changed only the Mongoose manifest lower bound and locked package to 9.12.2.
- Rationale and verification: [change record](docs/ai/change-records/fix__mongoose-security-patch.md).


#### Authentication concurrency protection (2026-12-09)

- Explicit maintainer request: choose and implement suitable authentication limits, then publish safely.
- Codex assisted with the HTTP admission wrapper and its regression; no new dependency.
- Design and verification: [change record](docs/ai/change-records/fix__auth-concurrency-limit.md).


#### Global authentication window (2026-12-09)

- Authorized follow-up: 30 admitted operations per rolling minute, shared by login and registration.
- Codex assisted with the bounded adapter window and HTTP regressions; no new dependency.
- Design and verification: [change record](docs/ai/change-records/fix__auth-global-window.md).


#### Username authentication windows (2026-12-09)

- Authorized final admission unit: five attempts per validated username and route per rolling minute.
- Codex assisted with bounded buckets and HTTP regressions, preserving earlier caps and main tests.
- Design and verification: [change record](docs/ai/change-records/fix__auth-user-window.md).


#### Backend closeout documentation (2026-12-09)

- Request: complete documentation using existing agreed decisions, without merging test-only work.
- Codex reconciled hosted API, existing branch settings and the authenticated leaderboard table.
- Evidence and checks: [change record](docs/ai/change-records/docs__backend-closeout.md).

#### Nest CLI development maintenance (2026-12-09)

- Request: split the approved development dependency update into two PRs; preserve production, tests, CI and the diagram.
- Scope and actual checks: [change record](docs/ai/change-records/fix__dev-cli-security.md).

#### MongoMemoryServer development maintenance (2026-12-09)

- Request: split the approved development dependency update into two PRs; preserve production, tests, CI and the diagram.
- Scope and actual checks: [change record](docs/ai/change-records/fix__test-mongodb-security.md).

#### Concise backend README (2026-12-10)

- Request: shorten the README for academic evaluation, keep required examples and diagram placeholders.
- Scope and checks: [change record](docs/ai/change-records/docs__concise-backend-readme.md).

#### Test organization (2026-12-10)

- Group application stories by subject and separate technical contracts/value checks from business suites.
- Normalize Mother/API filenames and relocate the shared level fixture without changing test bodies.
- Keep technical suites explicitly selected by the default runner; update relative imports, including integration support.
- No production, dependencies, CI workflow or database changes. Test-discovery configuration is the only operational edit.
- Verification: preserve baseline case identities and outcomes; run default tests, types, lint and dedicated runners.

#### Classroom test slice 02-fit (2026-12-10)

- Express fit rules as business scenarios.
- Preserve reviewed scenarios and retained technical coverage; production and dependencies are unchanged.
- Verification: default tests, typecheck and lint for this intermediate slice; documentation links checked separately.

#### Classroom test slice 03-sort (2026-12-10)

- Express sort setup as business scenarios.
- Preserve reviewed scenarios and retained technical coverage; production and dependencies are unchanged.
- Verification: default tests, typecheck and lint for this intermediate slice; documentation links checked separately.

#### Classroom test slice 04-domain-progress (2026-12-10)

- Express merge rules as business scenarios.
- Preserve reviewed scenarios and retained technical coverage; production and dependencies are unchanged.
- Verification: default tests, typecheck and lint for this intermediate slice; documentation links checked separately.

#### Classroom test slice 05-personal-best (2026-12-10)

- Express personal best rules as business scenarios.
- Preserve reviewed scenarios and retained technical coverage; production and dependencies are unchanged.
- Verification: default tests, typecheck and lint for this intermediate slice; documentation links checked separately.

#### Classroom test slice 06-level-operations (2026-12-10)

- Clarify level operation outcomes.
- Preserve reviewed scenarios and retained technical coverage; production and dependencies are unchanged.
- Verification: default tests, typecheck and lint for this intermediate slice; documentation links checked separately.

#### Classroom test slice 07-ranking-scope (2026-12-10)

- Clarify ranking scope scenarios.
- Preserve reviewed scenarios and retained technical coverage; production and dependencies are unchanged.
- Verification: default tests, typecheck and lint for this intermediate slice; documentation links checked separately.

#### Classroom test slice 08-ranking-positions (2026-12-10)

- Clarify ranking position scenarios.
- Preserve reviewed scenarios and retained technical coverage; production and dependencies are unchanged.
- Verification: default tests, typecheck and lint for this intermediate slice; documentation links checked separately.

#### Classroom test slice 09-application-progress (2026-12-10)

- Clarify progress application scenarios.
- Preserve reviewed scenarios and retained technical coverage; production and dependencies are unchanged.
- Verification: default tests, typecheck and lint for this intermediate slice; documentation links checked separately.

#### Classroom test slice 10-submit-score (2026-12-10)

- Clarify score submission scenarios.
- Preserve reviewed scenarios and retained technical coverage; production and dependencies are unchanged.
- Verification: default tests, typecheck and lint for this intermediate slice; documentation links checked separately.

#### Classroom test slice 11-case-catalogue (2026-12-10)

- Document reviewed given when then cases.
- Preserve reviewed scenarios and retained technical coverage; production and dependencies are unchanged.
- Verification: default tests, typecheck and lint for this intermediate slice; documentation links checked separately.

#### Test catalogue navigation (2026-12-10)

- Link the main README test section to the case catalogue and support guide.
- Distinguish default domain/application/technical checks from separate architecture, integration and seed commands.
- Documentation-only change; verify local links, existing script names and unchanged content outside the test section.

#### Timed matches between friends (2026-12-11)

- Request: add a three-minute online Hexa Sort competition with independent boards,
  identical starting conditions, retained terminal scores, ties and abandonment.
- Codex assisted with the design, match rules, HTTP and MongoDB adapters, OpenAPI,
  behavior tests and local checks. The human confirmed the rules and approved the design.
- The server accepts reported totals and does not validate moves. Neither personal
  records nor the friends leaderboard store these results.
- Scope and checks: [change record](docs/ai/change-records/feat__sort-online-match.md).

#### Immediate loss in online matches (2026-12-12)

- The user clarified that running out of moves immediately ends the match in
  the opponent's favor, even if the losing player has more points.
- Codex corrected the domain rule, OpenAPI descriptions, documentation and
  tests, including simultaneous reports against a disposable local database.
  See the [verification record](docs/ai/change-records/feat__sort-online-match.md).

#### Online match delivery slices (2026-12-12)

The approved implementation is delivered in two PRs. This first slice contains
domain and application behavior with its unit tests. HTTP, MongoDB and their
integration tests follow in the second slice. No gameplay rule is changed.

The second slice completes HTTP and MongoDB adapters, module registration,
OpenAPI and disposable-database integration scenarios. The original feature
branch and its worktree remain unchanged.

#### Backend AOP & DIP Hardening (2026-12-13)

- **Branch:** `refactor/backend-aop-dip` (change record: [refactor__backend-aop-dip.md](docs/ai/change-records/refactor__backend-aop-dip.md)).
- **Tool & model:** Antigravity (Gemini 4 Neon).
- **Human directives & decisions:** Implement library-free AOP `LoggingTimingUseCaseDecorator` over `IUseCase`, align the remaining 7 use cases (`GetLeaderboardUseCase`, `QueryLeaderboardUseCase`, `SubmitScoreUseCase`, `ListFriendsUseCase`, `SendFriendInvitationUseCase`, `RespondFriendInvitationUseCase`, `RemoveFriendUseCase`) to `IUseCase`, introduce `ITokenVerifier` port for `JwtAuthGuard` (DIP), add `OnModuleInit` index creation in `ProgressModule`, and complete Swagger schemas on `FriendsController`.
- **What AI produced:** Added `IUseCaseLogger` (`src/application/ports/logger.ts`), `LoggingTimingUseCaseDecorator` (`src/application/decorators/logging-timing-use-case.decorator.ts`), `StructuredUseCaseLogger` (`src/adapters/system/structured-use-case-logger.ts`), `ITokenVerifier` + `TOKEN_VERIFIER` (`token-issuer.ts`, `auth.tokens.ts`, `jwt-token-issuer.ts`, `jwt-auth.guard.ts`, `auth.module.ts`), `OnModuleInit` in `ProgressModule`, OpenAPI `@ApiBody`/response schemas in `FriendsController`, and unit tests in `test/application/logging-timing-use-case.decorator.spec.ts`.
- **Verification:** `npm run typecheck` (0 errors), `npm run lint` (0 warnings, 0 errors on 250 files), `npm test` (18/18 files, 193/193 tests), `npm run test:architecture`, and `npm run build` all green.

#### Live opponent board snapshots in online matches (2026-12-12)

- **Branch:** `feat/online-sort-live-board` (change record: [feat__online-sort-live-board.md](docs/ai/change-records/feat__online-sort-live-board.md)).
- **Tool & model:** Antigravity (Gemini 4 Neon).
- **Human directives & decisions:** Extend Ivifer's online match backend so each participant can observe the opponent's live board state during the 3-minute match while strictly following SOLID, Clean Architecture, and the repo harness (human-approved change record before editing `src/**`).
- **What AI produced:** Added generic, bounded, immutable `BoardSnapshot` value object in `src/domain/matches/match-values.ts`; integrated `Optional<BoardSnapshot>` into `ScoreReport`, `MatchPlayer`, and idempotent retry checks in `src/domain/matches/match.ts`; updated HTTP request/response mappers, OpenAPI schemas, and Mongoose schema/mapper; added 4 domain tests in `test/domain/matches/match.spec.ts`.
- **Verification:** `npm run typecheck` (0 errors), `npm run lint` (0 warnings, 0 errors), `npm test` (195/195), `npm run test:architecture` (21/21), and `test/integration/matches/matches.spec.ts` (14/14).

#### Backend documentation closeout (2026-12-12)

- **Tools:** Codex for documentation editing and repository checks; GPT-6.1 Sol for read-only documentation audits. No model is inferred for the primary Codex session.
- **Human direction and review:** Ivifer1 reviewed the README presentation, prioritized detailed business unit cases over concise technical indexes, requested descriptive friendship-guide names and documentation matching actual behavior, approved the backend-only editable diagram copy and its size exception, and explicitly authorized publication and merge.
- **Assistance delivered:** Updated the root README with supplied diagram images, links and descriptions; included a backend-only editable source; reorganized the test catalogue and added the missing progress-view contract link; completed folder guides; reconciled layer guides, requirements, glossary, extensibility, the central API contract and online documentation. Friendship guides now use descriptive filenames. Production code, executable tests, dependencies and formal Draft/Proposed statuses were unchanged.
- **Review corrections:** The initial test index omitted one technical suite. The editable diagram source was missing from the repository despite external links. Several descriptions predated friendships, online matches and restored integration suites. Source inspection also showed that decline checks the addressee without a pending-only restriction and ranking responses omit `audience`; the guides were corrected without altering implementation.
- **Delivery and evidence:** [PR #128](https://github.com/Ivifer1/hexablock-backend/pull/128), [PR #129](https://github.com/Ivifer1/hexablock-backend/pull/129) and [PR #130](https://github.com/Ivifer1/hexablock-backend/pull/130) were merged with merge commits. All 38 test files are indexed, the 59 numbered business-case rows were preserved, and documentation links plus editable-diagram page/cell references were checked. The final [main CI run 49063089848](https://github.com/Ivifer1/hexablock-backend/actions/runs/49063089848) succeeded at `6060a42`, including lint, types, tests, seeds, architecture, integration and build. This is recorded evidence for that commit, not a live test counter.
- **Final viewer correction:** The legacy HTML viewer referenced a nonexistent SVG. Its image path and fallback now point to the published class-diagram PNG; a focused local asset-resolution check reproduced the missing target before the fix and passed afterward. Zoom/pan JavaScript is unchanged.
- **Limits and evaluation:** Documentation audits and port doubles do not prove deployment, production database readiness, complete API coverage or device behavior. Historical records were retained rather than rewritten. Human review was essential to catch missing deliverables and overly broad documentation claims; generated text was checked against source rather than treated as authority.

## Critical Evaluation

### Declared percentages

- **Backend code and tests written with AI assistance: 100%.**
- **Solution direction, critical review, and final approval: team-owned (nearly 100% of tests and every PR reviewed by the team; collaborative design with AI proposals).**
- These percentages describe different activities and are **not added together**. Saying 100% does not mean the code was accepted unreviewed: the hands-on technical coding was performed by AI tools, and AI frequently proposed architectural designs and implementation options, while the human team critically evaluated, refined, and approved those proposals—retaining ownership of Clean Architecture boundaries, use-case contracts, review standards, and integration checks.

### Errors and suboptimal outputs caught and corrected

Concrete issues caught during human review, live phone integration and automated checks included:
  - Sparse or unsafe integer coordinates in level definitions (fixed with dense defensive copies and `Number.isSafeInteger` checks).
  - JSON numeric precision/rounding issues in progress sync (fixed via custom JSON reviver `recordExactJsonNumber`).
  - A MongoDB index that could appear listed before accepting a query hint (fixed with explicit named-index readiness checks).
  - Missing `progress` and `personal_bests` collections/indexes on fresh databases (caught during live phone integration).
  - Duplicate `app.enableCors(...)` calls with mismatched `credentials`/`exposedHeaders` options in `configure-app.ts` and an orphaned `test/friends.e2e-spec.ts` suite excluded from Vitest integration config (both fixed during final pre-submission audit).
  - Duplicated `if (kind === 'game')` ranking scope branching across `SubmitScoreUseCase` and `QueryLeaderboardUseCase` and unguarded `gameId` mutation on `MongoLevelRepository.replace()` (refactored via polymorphic `IRankingScopePolicy` strategies and atomic `{ _id, gameId }` replace filter; initial integration test fixture used `HexaFitSection` under `hexa-sort` and was caught by `LevelValidator` before reaching Mongo, then fixed to a valid `HexaSortSection` fixture).
  - Independent runtime setup was unavailable for the #56 HTTP verifier; local project checks passed and native review was approved. Remaining documented coverage limits include unhinted leaderboard query-plan selection and a mixed valid/invalid HTTP failure fixture.

### Team Reflection on Productivity and Code Quality

Using AI tools had a clear, direct impact on our productivity. It allowed a small team to design and deliver a full Clean Architecture backend with JWT authentication, MongoDB/Mongoose persistence, generic level validation, progress sync, personal bests, global and friends leaderboards, live online Hexa Sort matches, Swagger/OpenAPI documentation, and a comprehensive automated test suite (business unit, architecture, seed, and integration tests) within the semester deadline. AI was especially helpful for accelerating boilerplate, repository/HTTP adapters, test scaffolding, and refactoring alternatives.

However, in terms of code quality, the experience taught us a fundamental lesson: **AI accelerates implementation, but it does not guarantee good design on its own.** On several occasions it introduced subtle flaws or shortcuts that only surfaced under critical review and live integration—such as incomplete coordinate and numeric-precision validation, missing MongoDB indexes on fresh databases, duplicated CORS configuration, or repeated ranking-scope conditionals that we refactored into polymorphic `IRankingScopePolicy` strategies.

What truly sustained code quality was establishing strict rules from the start: Clean Architecture enforced by `oxlint` and automated boundary tests, explicit use-case specs, Given/When/Then business tests backed by Object Mothers and Testing APIs, manual PR reviews, and real client-backend integration testing. When AI operates inside a well-defined architecture under critical team oversight, it significantly raises both speed and consistency. Without that human judgment, AI can generate impressive code rapidly—but without accounting for the long-term scalability and maintainability of the system.

Today, not using AI means falling behind. It is humanly impossible to match the raw development pace of a machine that processes and writes code far faster than we can; and even if we could, AI often reaches stronger technical solutions by systematically considering edge cases, knowing language idioms deeply, and tackling complex bugs that might take a human weeks or even months to debug. That said, **AI is only as smart as the person directing it.** Providing clear instructions, architectural boundaries, and verification tools is essential to avoid producing fragile, "vibecoded," disposable software.

