# Change record: refactor/backend-aop-dip

Status: APPROVED
<!-- Approved by human directive (2026-12-13 /goal). -->
Author(s): Sebastian with Antigravity (Gemini 4 Neon)
Date: 2026-12-13

## Spec and traceability
- Use cases: All authenticated & public use cases (UC-001..UC-010, Friends, Leaderboard, Scores, Progress)
- Requirements: NFR-002 (Clean Architecture dependency rule), NFR-003 (AOP without libraries), NFR-005 (OpenAPI/Swagger documentation)

## Problem
1. No generic AOP Decorator wraps `IUseCase` for cross-cutting logging and timing without external libraries.
2. Seven application use cases (`GetLeaderboardUseCase`, `QueryLeaderboardUseCase`, `SubmitScoreUseCase`, `ListFriendsUseCase`, `SendFriendInvitationUseCase`, `RespondFriendInvitationUseCase`, `RemoveFriendUseCase`) do not declare `implements IUseCase<TInput, TOutput>`.
3. `JwtAuthGuard` depends directly on concrete `JwtTokenIssuer` instead of an `ITokenVerifier` port (DIP violation).
4. `ProgressModule` does not implement `OnModuleInit` to ensure MongoDB indexes on startup (unlike `ScoresModule`).
5. `FriendsController` is missing `@ApiBody` and response schema definitions in Swagger/OpenAPI.

## Proposed design
| Type | Kind | Layer | Responsibility (one sentence) |
| --- | --- | --- | --- |
| `IUseCaseLogger` | Output Port | Application | Framework-independent logging port for cross-cutting use-case decorators. |
| `LoggingTimingUseCaseDecorator<TInput, TOutput>` | GoF Decorator (AOP) | Application | Wraps any `IUseCase<TInput, TOutput>` to measure execution time via `IClock` and log start/success/error via `IUseCaseLogger`. |
| `StructuredUseCaseLogger` | Adapter | Adapters | Implements `IUseCaseLogger` writing structured JSON logs to stdout/stderr. |
| `ITokenVerifier` | Output Port | Application | Segregated token verification port (`verify(token)`) consumed by `JwtAuthGuard` (DIP/ISP). |
| 7 Use Cases | Use Cases (Updated) | Application | Explicitly implement `IUseCase<TInput, TOutput>` so any decorator can wrap them uniformly. |
| `JwtAuthGuard` & `AuthModule` | Guard & Module (Updated) | Adapters / Infrastructure | Inject `ITokenVerifier` via `TOKEN_VERIFIER` symbol instead of concrete `JwtTokenIssuer`; wrap auth use cases with `LoggingTimingUseCaseDecorator`. |
| `ProgressModule` | Module (Updated) | Infrastructure | Implements `OnModuleInit` to run `progressModel.createIndexes()` on startup. |
| `FriendsController` | Controller (Updated) | Adapters | Adds `@ApiBody` and structured OpenAPI schemas for all Friends endpoints. |

## Clean Architecture
- `application/` remains 100% plain TypeScript (zero NestJS/JWT/Mongoose imports).
- `TOKEN_VERIFIER` lives in `adapters/http/auth/auth.tokens.ts` so `JwtAuthGuard` never imports `infrastructure/`.

## SOLID
- **SRP / OCP (AOP):** `LoggingTimingUseCaseDecorator` adds logging and timing to any `IUseCase` without modifying business logic.
- **ISP / DIP:** `ITokenVerifier` segregates token verification from token issuance (`ITokenIssuer`), and `JwtAuthGuard` depends only on `ITokenVerifier`.

## Verification
- `npm run typecheck` — 0 errors.
- `npm run lint` (`oxlint --type-aware src/ test/`) — 0 warnings, 0 errors across 250 files.
- `npm test` (`vitest run`) — 18/18 test files, 193/193 tests passing (including `logging-timing-use-case.decorator.spec.ts`).
- `npm run test:architecture` & `npm run build` — green.

## AI usage
- Tool & model: Antigravity (Gemini 4 Neon).
- Prompt: Implement Priority 4.3 backend AOP & DIP refactors (`LoggingTimingUseCaseDecorator` over `IUseCase`, align remaining 7 use cases to `IUseCase`, introduce `ITokenVerifier` port for `JwtAuthGuard`, add `OnModuleInit` index creation in `ProgressModule`, complete Swagger metadata in `FriendsController`), following the repository harness and AI Usage logging.
- Result: Implemented all AOP/DIP/index/Swagger enhancements with full unit, lint, typecheck, and architecture verification.
