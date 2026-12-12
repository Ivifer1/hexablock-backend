# Change record: feat/friends-leaderboard

Status: APPROVED
<!-- Only a human changes this line to "Status: APPROVED" (hooks block the agent from doing it). -->
Author(s): Sebastian with Antigravity (Gemini 4 Neon)
Date: 2026-12-10

## Spec and traceability
- Use cases: UC-012 (Manage friend invitations and friendships), UC-013 (Read friends leaderboard), UC-011 (Read leaderboard — backward compatible)
- Requirements: FR-006, FR-007, FR-011, FR-012, NFR-001, NFR-002, NFR-003, C-001, C-002, C-003, C-004
- Business rules covered: BR-012-1..5, BR-013-1..4, BR-011-1..6

## Problem
HexaBlock Suite currently supports only global leaderboards (`GET /api/v1/leaderboard/:gameId`) and has no concept of friends or friend invitations. Players cannot add friends to their account or compare scores exclusively against their friends across all registered game variants. Additionally, `hexa-relic` is not yet registered in `GameCatalog`, and CORS is not enabled for local web testing on `localhost`.

## Proposed design
Introduce a `Friendship` aggregate in the domain, four focused friendship use cases in `application`, and an Open/Closed `ILeaderboardAudiencePolicy` Strategy + `LeaderboardAudienceRegistry` so `QueryLeaderboardUseCase` supports `global` and `friends` (and future audiences like clans) across every registered `GameId` without branching on variant or audience.

| Type | Kind | Layer | Responsibility (one sentence) |
| --- | --- | --- | --- |
| `FriendshipId` | Value Object | `domain/friendship` | Validates and wraps a non-empty friendship identifier. |
| `FriendshipStatus` | Type | `domain/friendship` | Represents the lifecycle states `'pending' \| 'accepted'`. |
| `Friendship` | Entity | `domain/friendship` | Enforces friendship invariants (no self-friendship, valid acceptance transition, participant queries). |
| `IFriendshipRepository` | Port | `application/ports` | Persists and queries friendships and accepted friend IDs by user. |
| `ILeaderboardAudiencePolicy` | Strategy Port | `application/ports` | Resolves the optional set of allowed `UserId`s for a leaderboard audience (`null` = unrestricted). |
| `LeaderboardAudienceRegistry` | Registry | `application/leaderboard` | Maps audience keys (`global`, `friends`) to their `ILeaderboardAudiencePolicy` strategy. |
| `GlobalAudiencePolicy` | Strategy | `application/leaderboard` | Returns `null` so all players are included in global rankings. |
| `FriendsAudiencePolicy` | Strategy | `application/leaderboard` | Returns `[requesterId, ...acceptedFriendIds]` via `IFriendshipRepository`. |
| `SendFriendInvitationUseCase` | Use Case | `application/use-cases` | Creates a pending invitation to an existing user by username, rejecting self and duplicate links. |
| `RespondFriendInvitationUseCase` | Use Case | `application/use-cases` | Allows the addressee to accept or decline a pending invitation. |
| `ListFriendsUseCase` | Use Case | `application/use-cases` | Lists accepted friends, incoming requests, and outgoing requests with resolved public usernames. |
| `RemoveFriendUseCase` | Use Case | `application/use-cases` | Removes an accepted friendship or cancels an outgoing pending invitation. |
| `QueryLeaderboardUseCase` | Use Case (updated) | `application/use-cases` | Accepts optional `audience` + `requesterId`, resolves allowed participants via `LeaderboardAudienceRegistry`, and delegates to `GetLeaderboardUseCase`. |
| `ILeaderboardQuery` | Port (updated) | `application/ports` | Accepts optional `participantIds?: readonly UserId[]` filter in `read(...)`. |
| `FriendsController` & mappers | Adapter | `adapters/http/friends` | Exposes REST + OpenAPI endpoints under `/api/v1/friends` protected by `JwtAuthGuard`. |
| `LeaderboardController` & `LeaderboardRequestMapper` | Adapter (updated) | `adapters/http/leaderboard` | Parses optional `audience` query parameter and forwards `@CurrentUser()` ID. |
| `MongoFriendshipRepository` & schema/mapper | Adapter | `adapters/persistence/mongo` | Stores friendships in MongoDB with a unique unordered pair key (`pairKey`) to prevent duplicates. |
| `MongoLeaderboardQuery` | Adapter (updated) | `adapters/persistence/mongo` | Filters `personal_bests` by `userId: { $in: ... }` when `participantIds` is provided. |
| `FriendsModule` & `LeaderboardModule` & `ProgressModule` | Composition Root | `infrastructure` | Wires repositories, strategies, use cases, registers `hexa-relic` in `GameCatalog`, and enables configurable CORS in `configureApp`. |

## Clean Architecture
- Dependency directions: `infrastructure → adapters → application → domain`.
- Ports declared in `application`: `IFriendshipRepository`, `ILeaderboardAudiencePolicy`, extended `ILeaderboardQuery`.
- Adapters in `adapters`: `FriendsController`, `MongoFriendshipRepository`, updated `LeaderboardController` and `MongoLeaderboardQuery`.
- Composition root: `FriendsModule`, `LeaderboardModule`, `ProgressModule`, `AppModule`, `configure-app.ts`.

## SOLID
- **SRP:** Each friendship action is its own use case (`SendFriendInvitationUseCase`, `RespondFriendInvitationUseCase`, `ListFriendsUseCase`, `RemoveFriendUseCase`); audience filtering is isolated in `ILeaderboardAudiencePolicy` implementations.
- **OCP:** Adding a new game mode requires only a `GameRegistration` entry in `ProgressModule`; adding a new leaderboard audience (e.g. `team`) requires only a new `ILeaderboardAudiencePolicy` registered in `LeaderboardAudienceRegistry`.
- **LSP:** Any `ILeaderboardAudiencePolicy` can be substituted in `QueryLeaderboardUseCase` without altering ranking semantics.
- **ISP:** `IFriendshipRepository` exposes focused friendship queries; `ILeaderboardAudiencePolicy` has a single `resolveAllowedParticipants(requesterId)` method.
- **DIP:** Use cases depend solely on `IFriendshipRepository`, `IUserRepository`, `ILeaderboardQuery`, `IGameRankingCatalog`, and `IClock`.

## Design patterns
| Pattern | Participants (role → class) | Problem it solves here | Simpler alternative rejected and why |
| --- | --- | --- | --- |
| Strategy + Registry | Strategy: `ILeaderboardAudiencePolicy`; Concrete: `GlobalAudiencePolicy`, `FriendsAudiencePolicy`; Registry: `LeaderboardAudienceRegistry`; Context: `QueryLeaderboardUseCase` | Filters leaderboard participants by audience without `if (audience === 'friends')` branching in use cases | Passing a boolean `friendsOnly` flag into `QueryLeaderboardUseCase` would couple leaderboard logic to `IFriendshipRepository` and violate OCP for future audiences |
| Repository | Port: `IFriendshipRepository`; Adapter: `MongoFriendshipRepository` | Keeps persistence and MongoDB pair-uniqueness indexing out of domain/application | Querying Mongoose models directly in use cases violates Clean Architecture |

## Extensibility and infrastructure independence
- To add a fifth/sixth game variant: register one `GameRegistration` in `ProgressModule` (`GameCatalog`). Global and friends leaderboards work automatically.
- Files that would NOT change: `Friendship`, all friendship use cases, `QueryLeaderboardUseCase`, `GetLeaderboardUseCase`, `LeaderboardController`, `MongoLeaderboardQuery`.
- Infrastructure swappable without touching domain/application: MongoDB (`MongoFriendshipRepository`, `MongoLeaderboardQuery`) can be replaced with any SQL/in-memory adapter.

## Alternatives considered
1. **Separate `/api/v1/friends/leaderboard/:gameId` endpoint:** Rejected because it duplicates validation, level-scope checks, and OpenAPI schemas already owned by `LeaderboardController` and `QueryLeaderboardUseCase`. Adding `?audience=friends` to `GET /api/v1/leaderboard/:gameId` reuses 100% of the generic leaderboard pipeline.
2. **Storing friend lists as an array on `User`:** Rejected because pending invitations need directional metadata (`requesterId`, `addresseeId`, `status`, `createdAt`) and bidirectional atomic updates are cleaner as a dedicated `Friendship` aggregate with a canonical `pairKey`.

## Test plan
| Spec element (flow / BR) | Test name (`should_…_when_…`) | Level |
| --- | --- | --- |
| BR-012-2 | `should_reject_invitation_when_user_invites_themselves` | unit |
| UC-012 Main 1 | `should_create_pending_invitation_when_target_user_exists` | unit |
| UC-012 E2 | `should_reject_invitation_when_target_username_does_not_exist` | unit |
| UC-012 E4 | `should_reject_invitation_when_friendship_already_exists` | unit |
| UC-012 Main 3 | `should_accept_invitation_when_addressee_responds` | unit |
| UC-012 E5 | `should_reject_accept_when_requester_tries_to_accept_own_invitation` | unit |
| UC-012 Main 4 | `should_decline_invitation_when_addressee_declines` | unit |
| UC-012 Main 5 | `should_remove_friendship_when_participant_deletes_it` | unit |
| UC-013 BR-013-1/2 | `should_return_only_self_and_accepted_friends_when_audience_is_friends` | unit |
| UC-013 A1 | `should_return_only_self_when_player_has_no_accepted_friends` | unit |
| UC-013 E1 | `should_reject_request_when_audience_is_unknown` | unit |
| UC-012 + UC-013 | End-to-end HTTP lifecycle: register two users, invite, accept, submit scores, query `?audience=friends` vs `global` | e2e |

## Open questions for the team
1. Should `CORS_ORIGIN` default to allowing `localhost` origins in local dev (`CORS_ORIGIN` env var override for production)? (Proposed: yes, allow configured `CORS_ORIGIN` or `true` when unset in dev).
2. Should `hexa-relic` be registered in `GameCatalog` as `BestScoreProgressModel` + `ranking: 'game'` so all 5 client modes work end-to-end with the friends leaderboard? (Proposed: yes).

## Implementation notes
Implemented `Friendship` aggregate (`src/domain/friendship/`), `IFriendshipRepository`, four friendship use cases, `ILeaderboardAudiencePolicy` + `LeaderboardAudienceRegistry` (`GlobalAudiencePolicy`, `FriendsAudiencePolicy`), `FriendsController`, `MongoFriendshipRepository`, `audience` support in `LeaderboardController`/`MongoLeaderboardQuery`, `hexa-relic` registration in `GameCatalog`, `USER_REPOSITORY` export in `AuthModule`, and configurable CORS in `configure-app.ts`.

## Verification
- `npm run typecheck`: 0 errors.
- `npm run lint`: 0 warnings and 0 errors across 204 files.
- `npm test`: 26/26 files, 280/280 tests passing (including `test/architecture/layer-boundaries.spec.ts` and new `friends.use-cases.spec.ts` + `friends-leaderboard.use-case.spec.ts`).
- `npm run test:e2e`: `test/leaderboard.e2e-spec.ts` (23/23) and `test/friends.e2e-spec.ts` (2/2) passing against `mongodb-memory-server`.

## AI usage
Recorded in root `AI_USAGE.md` under `Friends Invitations & Generic Friends Leaderboard (2026-12-10)`.
