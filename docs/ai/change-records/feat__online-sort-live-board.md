# Change record: feat/online-sort-live-board

Status: APPROVED
<!-- Only a human changes this line to "Status: APPROVED" (hooks block the agent from doing it). -->
Author(s): Sebastian with Antigravity (Gemini)
Date: 2026-12-12

## Spec and traceability
- Use cases: Online matches extension (`docs/specs/online-matches.md`)
- Requirements: Reuses UC-004 (public levels), UC-012 (accepted friendships), NFR-002 (isolated testing), Clean Architecture & SOLID constraints
- Business rules covered:
  - Participants share a live view of each other's board during an active match without altering match adjudication rules (immediate loss on no moves/abandon, deadline score comparison).
  - Board snapshots are optional and bounded so legacy clients and score-only reports remain compatible.
  - Only participants of the match can read or update board snapshots; late or out-of-order reports cannot overwrite newer snapshots or reopen settled matches.

## Problem
Currently, `PUT /api/v1/matches/:id/score` only accepts `{ sequence, score, finished }`, and `MatchPlayer` only stores numeric score and terminal flags. As a result, a player cannot see their opponent's live board state during a three-minute online match.

## Proposed design
Extend `ScoreReport` and `MatchPlayer` with an optional, generic, immutable `BoardSnapshot` value object representing cell-keyed token stacks (`readonly { key: string; tokens: readonly string[] }[]`) with strict domain bounds (max 64 cells, max 32 tokens per cell, max 24 chars per token). The backend stays completely game-agnostic (no Hexa Sort rules or tile validation in the domain) while persisting and returning each player's latest board snapshot inside the existing `GET /matches/:id` and `PUT /matches/:id/score` responses.

| Type | Kind | Layer | Responsibility |
| --- | --- | --- | --- |
| `BoardSnapshot`, `BoardSnapshotCell` | Value object | Domain | Validate and immutably hold a bounded generic board snapshot (cell keys and ordered token strings) with structural equality for idempotent retries. |
| `ScoreReport`, `MatchPlayer`, `Match` | Entity / records | Domain | Carry `Optional<BoardSnapshot>` on reports and player state; include snapshot equality in idempotent retry checks and preserve the latest accepted snapshot. |
| `match-request.mapper.ts` | HTTP mapper | Adapters | Parse and validate optional `board` payload (`{ cells: { key, tokens }[] }`) on `PUT /matches/:id/score`, rejecting malformed shapes with `400`. |
| `match-response.mapper.ts` | HTTP mapper | Adapters | Serialize each player's `board` (`{ cells: ... } | null`) in match responses. |
| `match.openapi.ts` | OpenAPI schema | Adapters | Document optional `board` request/response schema in Swagger. |
| `match.schema.ts`, `match.mapper.ts` | Persistence adapter | Adapters | Persist and restore optional `board` snapshot per player in MongoDB documents. |

## Clean Architecture
- Dependency directions: `infrastructure → adapters → application → domain`.
- `BoardSnapshot` lives in `domain/matches/match-values.ts` as pure TypeScript with zero NestJS/Mongoose imports.
- `IMatchRepository` and match use cases (`ReportMatchScore`, `GetMatch`, `ListMatches`) remain unchanged because `ScoreReport` already flows through them.
- HTTP DTO parsing/serialization and MongoDB mapping stay isolated in `adapters/http/matches/` and `adapters/persistence/mongo/matches/`.

## SOLID
- **SRP:** `BoardSnapshot` validates and compares board snapshot invariants; `Match` only enforces turn ordering, idempotency, and match lifecycle; HTTP and Mongo mappers translate wire/storage formats.
- **OCP:** `BoardSnapshot` uses generic `{ key, tokens }` cells instead of Hexa Sort-specific types, so future hex variants (e.g. Hexa Merge or Hexa Fit) can broadcast live boards without editing `Match`, use cases, or controllers.
- **LSP:** Existing `ScoreReport` callers omitting `board` behave identically via `Optional.empty()`.
- **DIP:** Domain and application depend only on `BoardSnapshot` value objects and `IMatchRepository`, never on Mongoose or Express.

## Design patterns
| Pattern | Participants | Problem it solves here | Simpler alternative rejected and why |
| --- | --- | --- | --- |
| Value Object | `BoardSnapshot` | Encapsulates payload bounds, immutability, and equality for idempotent score retries. | Storing raw `unknown` / `Record<string, any>` would allow unbounded documents, break strict typing, and leak malformed payloads into the domain. |
| Adapter / Mapper | `match-request.mapper.ts`, `match-response.mapper.ts`, `MatchMapper` | Keeps HTTP and MongoDB representations decoupled from domain objects. | Exposing Mongoose subdocuments directly would couple API responses to database internals. |

## Extensibility and infrastructure independence
- A new game variant can publish its live board using the same `{ key, tokens }` snapshot contract without changing `Match`, `MatchesController`, or `MongoMatchRepository`.
- Swapping HTTP polling for WebSockets or SSE later would only add a new adapter reading/broadcasting `MatchView`; domain and use cases stay untouched.

## Alternatives considered
- **WebSockets (`@nestjs/websockets` + `socket.io`):** Lower latency (~100ms), but introduces new dependencies (requires team approval), connection/reconnection/auth lifecycle complexity, and Render deployment tuning. Rejected for now in favor of extending the existing authenticated HTTP polling contract (polling every ~1s during active play gives smooth live visibility with zero new dependencies).
- **Sending move lists and replaying on the opponent client:** Smaller payloads per move, but couples the backend to variant-specific move schemas and requires the opponent client to run a second full `GameEngine` and handle partial/corrupted move replay. Rejected in favor of bounded cell snapshots.

## Test plan
| Spec element | Test name | Level |
| --- | --- | --- |
| Live board snapshot | `should_store_and_return_board_snapshot_when_player_reports_score` | Unit (Domain) |
| Idempotent retry | `should_treat_identical_report_with_same_board_as_idempotent` | Unit (Domain) |
| Conflict on altered retry | `should_reject_same_sequence_when_board_snapshot_differs` | Unit (Domain) |
| Bounds validation | `should_reject_board_snapshot_exceeding_cell_or_token_limits` | Unit (Domain) |
| Backward compatibility | `should_accept_score_report_without_board_snapshot` | Unit (Domain) + Integration (HTTP) |
| Persistence & HTTP | `should_persist_and_expose_opponent_board_snapshot_over_http` | Integration (MongoDB + HTTP) |

## Open questions for the team
- None blocking; confirm that extending `PUT /matches/:id/score` with an optional bounded `board` snapshot (preserving HTTP polling without adding WebSocket dependencies) matches the desired scope.

## Implementation notes
- Added immutable, bounded `BoardSnapshot` and `BoardSnapshotCell` value objects in `src/domain/matches/match-values.ts` (max 64 cells, 32 tokens per cell, 16-char keys, 24-char tokens) with deterministic key-sorted equality.
- Extended `ScoreReport` and `MatchPlayer` in `src/domain/matches/match.ts` with `Optional<BoardSnapshot>`, preserving backward compatibility for score-only reports and checking snapshot equality on idempotent retries.
- Updated `match-request.mapper.ts`, `match-response.mapper.ts`, `match.openapi.ts`, `match.schema.ts`, and `match.mapper.ts` to validate, persist, and serialize `board` per player.
- Added 4 domain tests in `test/domain/matches/match.spec.ts` covering snapshot storage, idempotent retry, conflict on modified board retry, and size bounds validation.

## Verification
- `npm run typecheck` — passed (0 errors).
- `npm run lint` — passed (`oxlint --type-aware`, 0 warnings, 0 errors).
- `npm test` — passed (17 suites, 195/195 unit tests including 23 match domain tests).
- `npm run test:architecture` — passed (21/21 layer-boundary checks).
- `npx vitest run --config vitest.config.integration.ts test/integration/matches/matches.spec.ts` — passed (14/14 real MongoDB + HTTP integration tests).

## AI usage
- **Tool & model:** Antigravity (Gemini 4 Neon).
- **Prompt summary:** Improve Ivifer's online Hexa Sort mode with live opponent board visibility while strictly following SOLID, Clean Architecture, and the repo harness.
- **What AI produced:** Design proposal (`Status: PROPOSED`, approved by human), `BoardSnapshot` value object, `Match` domain integration, HTTP/OpenAPI/MongoDB mappers, and domain unit tests.
- **Human oversight:** Approved the change record and verified scope (HTTP polling extension without adding WebSocket dependencies). Recorded in `AI_USAGE.md`.
