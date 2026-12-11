# UC-013 Read friends leaderboard for any registered variant

| Field | Value |
| --- | --- |
| ID | UC-013 |
| Primary actor | Signed-in player, via the game client |
| Goal | Compare personal best scores against accepted friends (and oneself) for any registered game variant or level. |
| Status | Draft |
| Linked requirements | FR-006, FR-007, FR-012, NFR-001, NFR-002 |
| Entities | User, GameId, Level, Score, Friendship, Leaderboard |

## Preconditions

- The player has a valid JWT session.
- The requested `gameId` is registered in `GameCatalog`.

## Trigger

- The player opens or switches the game/level filter on the Friends Leaderboard view.

## Main success scenario

1. The client sends `GET /api/v1/leaderboard/{gameId}?audience=friends` (plus `levelId` for level-ranked variants and optional `limit`).
2. The API authenticates the session and resolves the audience strategy (`friends` vs default `global`) via `ILeaderboardAudienceRegistry`.
3. `FriendsAudiencePolicy` queries `IFriendshipRepository.findAcceptedFriendIds(userId)` and returns `[userId, ...friendIds]`.
4. `QueryLeaderboardUseCase` validates `gameId` / `levelId` via `IGameRankingCatalog` and delegates to `GetLeaderboardUseCase` with the allowed participant filter.
5. `ILeaderboardQuery.read(scope, limit, participantIds)` reads only personal bests belonging to the player or their accepted friends, ordered by score descending, then `achievedAt` ascending.
6. The API returns `200` with `gameId`, optional `levelId`, `audience`, and ranked `entries`.

## Alternative flows

- **A1 — Player has no accepted friends:** `participantIds` contains only `[userId]`; the leaderboard returns the player's own score (if any) at rank 1, or `entries: []` if none.
- **A2 — Pending invitations exist:** Pending invitations are excluded; only `accepted` friends appear.
- **A3 — Default audience omitted:** `audience` defaults to `global`, preserving 100% backward compatibility with UC-011.

## Exception flows

- **E1 — Invalid audience value:** Any value other than registered audiences (`global`, `friends`) returns `400`.
- **E2 — Same auth/scope errors as UC-011:** `401` unauthenticated, `404` unknown variant, `400` invalid limit or level scope.

## Business rules

- BR-013-1: The friends leaderboard always includes the requesting player alongside their `accepted` friends.
- BR-013-2: Pending invitations never grant visibility into another player's scores in the friends leaderboard.
- BR-013-3: Ranking order, tie-breaking (`1, 1, 3`), and `limit` (1–100, default 10) follow UC-011 identically.
- BR-013-4: Adding a new game variant to `GameCatalog` automatically enables both global and friends leaderboards with zero changes to leaderboard or friendship use cases.
