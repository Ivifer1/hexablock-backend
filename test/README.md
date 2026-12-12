# Backend test cases

This guide indexes the backend test suites currently present in this branch. Start with the relevant
category below; the online case catalogue is one part of the suite, not the whole backend.
Links describe test intent, not a claim of complete coverage or a new successful test run.

## Run and review

| Command | Scope |
| --- | --- |
| `npm test` | Domain, application and separate technical scenarios. |
| `npm run test:architecture` | Import dependency checks between layers. |
| `npm run test:integration` | HTTP and persistence integration, including the authentication and friends E2E files listed below. |
| `npm run test:seed` | Sort seed unit and disposable-MongoDB scenarios. |
| `npm run test:seed:fit` | Fit seed unit and disposable-MongoDB scenarios. |
| `npm run typecheck` | TypeScript checks. |
| `npm run lint` | Source and test lint checks. |

`npm test` selects domain, application and technical suites, but not architecture, integration or seed suites. Integration and seed persistence
checks use disposable MongoDB, not a deployed server or real player data. See the
[integration setup guide](integration/README.md) and [test support guide](support/README.md).
Read a scenario before its subject-specific Testing API and Object Mother.

## Domain

| Subject | Test file | Observable rules |
| --- | --- | --- |
| Progress | [progress.spec.ts](domain/progress/progress.spec.ts) | Initial state, per-level progress and star bounds. |
| Personal best | [personal-best.spec.ts](domain/scores/personal-best.spec.ts) | Retained maximum score and achievement date. |
| Online matches | [match.spec.ts](domain/matches/match.spec.ts) | Timing, results, sequenced reports and board snapshots. |

| Board definition | [board.spec.ts](domain/levels/board.spec.ts) | Board coordinates and level structure. |
| Fit pieces | [fit-pieces.spec.ts](domain/levels/fit-pieces.spec.ts) | Valid pieces and placement definitions. |
| Fit stars | [fit-stars.spec.ts](domain/levels/fit-stars.spec.ts) | Star threshold rules. |
| Sort setup | [sort-definition.spec.ts](domain/levels/sort-definition.spec.ts) | Valid Sort challenge configuration. |

## Application

| Subject | Test file | Observable rules |
| --- | --- | --- |
| Read progress | [read-progress.spec.ts](application/progress/read-progress.spec.ts) | Read and list player progress. |
| Synchronize progress | [sync-progress.spec.ts](application/progress/sync-progress.spec.ts) | Merge player progress and handle failures. |
| Public levels | [public-levels.use-cases.spec.ts](application/levels/public-levels.use-cases.spec.ts) | Read definitions and filter by game. |
| Level management | [manage-levels.use-cases.spec.ts](application/levels/manage-levels.use-cases.spec.ts) | Create and replace definitions; missing levels. |
| Score submission | [submit-score.use-case.spec.ts](application/scores/submit-score.use-case.spec.ts) | Submit scores by game or level. |
| Leaderboard scope | [query-leaderboard.use-case.spec.ts](application/leaderboard/query-leaderboard.use-case.spec.ts) | Select scope; reject unknown games. |
| Leaderboard positions | [get-leaderboard.use-case.spec.ts](application/leaderboard/get-leaderboard.use-case.spec.ts) | Ranks, ties and limits. |
| Friendships | [friends.use-cases.spec.ts](application/friends.use-cases.spec.ts) | Invitations and access restrictions. |
| Friends leaderboard | [friends-leaderboard.use-case.spec.ts](application/friends-leaderboard.use-case.spec.ts) | Global or accepted-friend audience. |
| Online admission | [create-match.spec.ts](application/matches/create-match.spec.ts) | Accepted friendships and eligible games. |
| Online races | [racing-reports.spec.ts](application/matches/racing-reports.spec.ts) | Competing score and no-move reports. |

## Integration and E2E

| Test file | Boundary checked |
| --- | --- |
| [environment.spec.ts](integration/database/environment.spec.ts) | Disposable runner isolation. |
| [progress-persistence.spec.ts](integration/progress/progress-persistence.spec.ts) | Player/game isolation and retained progress. |
| [score-persistence.spec.ts](integration/scores/score-persistence.spec.ts) | Maximum scores separated by player, game and level. |
| [leaderboard-persistence.spec.ts](integration/leaderboard/leaderboard-persistence.spec.ts) | Filtering, order and ranks. |
| [level-persistence.spec.ts](integration/levels/level-persistence.spec.ts) | Round-trip definitions, ordering and duplicates. |
| [progress.http.integration.spec.ts](integration/http/progress.http.integration.spec.ts) | Authentication, progress isolation and invalid JSON. |
| [score-levels.http.integration.spec.ts](integration/http/score-levels.http.integration.spec.ts) | Score/ranking HTTP and administrative level writes. |
| [matches.spec.ts](integration/matches/matches.spec.ts) | Online HTTP access, concurrent updates and outcomes. |
| [auth-limits.e2e-spec.ts](auth-limits.e2e-spec.ts) | Authentication rate and concurrent-request limits. |
| [friends.e2e-spec.ts](friends.e2e-spec.ts) | Invitations, acceptance, audience and authenticated access. |

The last two E2E files live directly under `test/`, but are selected by the integration runner.

## Technical contracts and values

| Subject | Test file | Observable contract |
| --- | --- | --- |
| Levels | [level-domain.spec.ts](technical/domain-values/level-domain.spec.ts) | Level ordering and board coordinates. |
| Fit definitions | [hexa-fit-section.spec.ts](technical/contracts/hexa-fit-section.spec.ts) | Board and piece compatibility. |
| Sort definitions | [hexa-sort-section.spec.ts](technical/domain-values/hexa-sort-section.spec.ts) | Valid Sort sections and seeds. |
| Level strategies | [level-section-registry.spec.ts](technical/contracts/level-section-registry.spec.ts) | Registered section strategies. |

## Architecture and seeds

| Test file | Scope |
| --- | --- |
| [layer-boundaries.spec.ts](architecture/layer-boundaries.spec.ts) | Allowed and forbidden imports; not a complete architecture certification. |
| [seed-sort-levels.seed-spec.ts](bootstrap/seed-sort-levels.seed-spec.ts) | Ten Sort levels and insert/preserve behavior. |
| [seed-sort-levels.mongo-spec.ts](bootstrap/seed-sort-levels.mongo-spec.ts) | Sort seed command, indexes and conflicts in disposable MongoDB. |
| [seed-fit-levels.fit-unit-spec.ts](bootstrap/seed-fit-levels.fit-unit-spec.ts) | Fifteen Fit levels and insert/preserve behavior. |
| [seed-fit-levels.fit-mongo-spec.ts](bootstrap/seed-fit-levels.fit-mongo-spec.ts) | Fit seed command, indexes and conflicts in disposable MongoDB. |

## Online match case catalogue

This catalogue follows the online-match tests currently present in this branch. `D`, `A` and `I`
are navigation identifiers for domain, application and HTTP/persistence integration cases; they are
not test counts or a claim of complete coverage.

### Run and read

```sh
npx --no-install vitest run test/domain/matches test/application/matches
npm run test:integration
```

Start with the clean stories, then consult their subject-specific Test APIs and Object Mother for
construction details. Business tests use in-memory collaborators; integration tests use HTTP and a
disposable MongoDB process. See the [domain](domain/matches/README.md),
[application](application/matches/README.md), [support](support/matches/README.md) and
[integration](integration/matches/README.md) guides.

### Domain

Tests: [match.spec.ts](domain/matches/match.spec.ts).

**When:** a player reports a score, finishes, abandons, or the match reaches its deadline.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D01 | Boundary | Ana has an accepted score of 90 and reports 80 after undoing a move. | The score becomes 80 and the match remains open. |
| D02 | Happy path / Boundary | Ana or Luis runs out of moves while the opponent leads, trails, or has an equal score. | The opponent wins immediately and both accepted scores remain. |
| D03 | Boundary | A player runs out of moves before either player has scored. | The other player wins with both scores at 0. |
| D04 | Boundary | Both players have scores when the deadline expires and one leads. | The player with the higher score wins. |
| D05 | Boundary | Both players have equal scores when the deadline expires. | The match ends in a draw. |
| D06 | Happy path | Ana abandons an active match while leading. | Luis wins; the reported scores remain. |
| D07 | Boundary | Ana submits a score just before the deadline. | The score is accepted and the match remains open. |
| D08 | Boundary | Ana reports while the countdown is still running or after the deadline. | Her score remains unchanged; the report is rejected. |
| D09 | Exception | Ana reports again after finishing because she has no moves left. | The accepted score remains and the report is rejected. |
| D10 | Exception | Ana submits an older sequence or reuses it with conflicting score or board data. | The accepted score remains and the stale/reused report is rejected. |

| D11 | Happy path | A report includes a valid board snapshot. | The accepted snapshot is retained and returned. |
| D12 | Boundary | A player repeats the exact sequence, score and board. | The report is idempotent. |
| D13 | Exception | A player reuses a sequence with a different board. | The conflicting report is rejected. |
| D14 | Boundary | A board exceeds the allowed cell or token bounds. | The snapshot is rejected. |

### Application

Tests: [create-match.spec.ts](application/matches/create-match.spec.ts) and
[racing-reports.spec.ts](application/matches/racing-reports.spec.ts).

**When:** a player invites an accepted friend to an eligible online match.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A01 | Happy path | Ana invites her accepted friend to a supported game. | One match is created in the waiting state; neither player is ready. |
| A02 | Exception | The friendship is pending or the caller is not one of its participants. | Creation is rejected; no match is stored and friendship data is unchanged. |
| A03 | Exception | The selected game is not eligible for online matches. | Creation is rejected; no match is stored and friendship data is unchanged. |

**When:** concurrent score or no-moves reports race to update the same match.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A04 | Concurrency | Both players report no moves, in either arrival order. | Only the first loss is accepted; the opponent wins and the other report conflicts. |
| A05 | Concurrency | Luis reports a score while Ana reports that she has no moves. | Both reports are accepted; Luis wins and both scores remain. |
| A06 | Boundary / Concurrency | Ana retries after her loss was accepted, including when the retry reaches the deadline. | The closed result and its revision remain unchanged; the retries conflict. |
| A07 | Boundary / Concurrency | A retry reaches the deadline while another player's score is reported. | Only the timely score is retained and the deadline result is final. |

These tests use in-memory match access and a controlled clock. They test application behavior under
concurrent calls, not MongoDB's persistence-level compare-and-swap.

### HTTP and persistence integration

Tests: [matches.spec.ts](integration/matches/matches.spec.ts). These rows are intentionally
separate from business unit cases: they exercise configured HTTP routes and real repositories using
disposable MongoDB.

**When:** a client uses the authenticated online-match HTTP API.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| I01 | Contract | The OpenAPI document is read. | Authenticated match routes are documented. |
| I02 | Validation | Existing personal-result endpoints receive rounded scores or stars. | The invalid values are rejected. |
| I03 | Authentication | A request has no session. | Access is denied. |
| I04 | Persistence / Concurrency | Match creation is retried concurrently. | The same single match snapshot is returned. |
| I05 | Authorization | A non-participant tries to view or participate in a match. | The match is hidden from that caller. |
| I06 | State transition | Friendship is removed before the second player becomes ready. | The match is not scheduled. |
| I07 | HTTP | The invited player polls invitations. | The waiting invitation is returned. |
| I08 | Snapshot | The level definition is replaced after a challenge is created. | The original challenge remains unchanged. |
| I09 | Concurrency / Reconnection | Both players become ready concurrently and reconnect. | One start is scheduled and the original deadline is retained. |
| I10 | Persistence / Business rule | The leading player runs out of moves after both players score. | The opponent wins, both scores and personal records remain, and the result cannot change. |
| I11 | Concurrency | Both players report no moves concurrently. | Only the first loss counts. |
| I12 | Deadline | Nobody polls at the deadline and a late report arrives. | The late report is ignored. |
| I13 | Idempotency | The leader's abandonment request is retried. | The same result is returned. |
| I14 | Validation / Persistence | Invalid or rounded reports arrive during a match. | The reports are rejected and totals remain unchanged. |

This catalogue describes these existing cases only. It does not certify exhaustive API coverage,
deployed-service behavior or actual-device behavior.

## Classroom scenario catalogue

The D/A identifiers below belong to this classroom catalogue; online D/A/I identifiers above are separate.
Rows group observable scenarios and are not executable test counts.

### Domain

#### Personal best

Tests: [personal-best.spec.ts](domain/scores/personal-best.spec.ts).

**When:** the player records a new result.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D01 | Boundary | The player has no personal best and achieves 0 points. | The first record is 0 points with the result's achievement time. |
| D02 | Happy path | The record is 120 points; the player later achieves 130. | The record becomes 130 with the new achievement time; player, game and level remain associated with it. |
| D03 | Boundary | The record is 120 points; the player later achieves another 120. | The score and original achievement time remain unchanged. |
| D04 | Happy path | The record is 120 points; the player later achieves 80. | The record remains 120 with its original achievement time. |

#### Combine progress from two devices

Tests: [progress.spec.ts](domain/progress/progress.spec.ts).

**When:** progress from the two devices is combined.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D05 | Happy path | The same player's game has 80 points on one device and 120 on the other. | The combined score is 120; neither input is changed. |
| D06 | Happy path | For the same level, one device reports completed / 1 star / 120 points and the other reports not completed / 3 stars / 80 points. | The combined level is completed / 3 stars / 120 points, without duplicating the level or changing either input. |
| D07 | Happy path | Each device contains progress for a different level. | Both levels and their progress are retained; neither input is changed. |
| D08 | Boundary | Devices contain shared and distinct levels; their order is reversed or the same progress is sent again. | Improvements and distinct levels are retained without duplication. The score-only reverse-order example also retains 120 over 80. |
| D09 | Exception | The progress belongs to different players, different games or different progress models. | The combination is rejected. |

The same suite retains progress-creation checks:

**When:** a progress record is created.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| Progress initialization | Boundary | A score-based game starts with no progress. | Its initial score is 0. |
| Level initialization | Boundary | A level-based game starts with no progress. | It has no global score or completed level entries. |
| Invalid level progress | Exception | A level has more than 3 stars, or a level appears twice. | Progress creation is rejected. |

#### Board definition

Tests: [board.spec.ts](domain/levels/board.spec.ts).

**When:** a level definition is validated.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D10 | Happy path / Exception | The board is a single cell, connected cells or separated groups, using the registered topology. | Connected boards are accepted; separated boards are rejected. Examples include axial adjacency, diagonal adjacency and another registered topology. |
| D11 | Exception | The board is empty or contains a repeated cell. | The definition is rejected. |

#### Fit pieces

Tests: [fit-pieces.spec.ts](domain/levels/fit-pieces.spec.ts).

**When:** a Fit level definition is validated.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D12 | Happy path / Exception | Pieces have distinct names, no pieces are supplied, or a name is repeated. | A valid piece collection is accepted; missing or repeated pieces are rejected. The documented multi-piece example is also accepted. |
| D13 | Happy path / Exception | A piece is connected and includes its origin, or is empty, repeats cells, omits its origin, has incompatible dimensions or is disconnected. | The valid shape is accepted; each invalid shape is rejected. |
| D14 | Happy path / Exception | The total piece area equals, is smaller than or is larger than the board area. | Equal areas are accepted; unequal areas are rejected. This does not prove that the puzzle has a solution. |

#### Fit star thresholds

Tests: [fit-stars.spec.ts](domain/levels/fit-stars.spec.ts).

**When:** a Fit level definition is validated.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D15 | Happy path / Boundary | There are no additional thresholds, one valid 2- or 3-star threshold, or both with the 3-star limits no easier than the 2-star limits. | The definition is accepted, including equal limits and limits supplied out of order. Examples use 2 stars at 6 moves / 90 seconds and 3 stars at 3 moves / 30 seconds. |
| D16 | Exception | An additional award is 1 or 4 stars, an award repeats, more than two thresholds are supplied, a move/time limit is non-positive, or 3 stars are easier to obtain than 2. | The definition is rejected. |

#### Sort definition

Tests: [sort-definition.spec.ts](domain/levels/sort-definition.spec.ts).

**When:** a Sort level definition is validated.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D17 | Happy path / Boundary / Exception | The clearing goal is 1 or 0 stacks; available piece types are distinct, missing, only one, or repeated. | The goal of 1 and at least two distinct types are accepted. Goal 0, fewer than two types and any repeated type are rejected. The documented valid example is also accepted. |
| D18 | Boundary / Exception | Initial stack-height ranges are 1-1, 1-9 or 9-9, or instead include 0, reach 10, or have a minimum above the maximum. | The valid ranges are accepted; each invalid range is rejected. |

Piece types here are game identities, not visual palette values.

### Application

#### Read player progress

Tests: [read-progress.spec.ts](application/progress/read-progress.spec.ts).

**When:** the player requests progress for a game or lists their saved game progress.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A01 | Boundary | A score-based game has never been played. | The returned score is 0, with no achievement time; reading does not save or change progress. |
| A02 | Boundary | Fit or Sort has never been played. | No level progress or global score is returned; reading does not save or change progress. |
| A03 | Happy path | Saved progress includes a score of 120 for one game and a completed Fit level with 2 stars / 90 points. | A game request returns its corresponding progress; listing returns both games. Saved values and dates remain unchanged. |

#### Synchronize player progress

Tests: [sync-progress.spec.ts](application/progress/sync-progress.spec.ts).

**When:** the player synchronizes progress.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A04 | Happy path | An 80-point attempt is confirmed as an existing 120-point record, or a Fit attempt is confirmed with improved fields and another saved level. | The attempt is submitted and the complete confirmed progress is returned, not merely the incoming attempt. |
| A05 | Exception | A score-based game receives no score or receives level records; a level-based game receives a global score. | The incompatible input is rejected and nothing is saved. |
| A06 | Boundary / Exception | Fit progress has 3 stars, Sort progress has 0 stars, or Sort progress has 1 star. | The first two inputs are accepted and their confirmed progress is returned; the Sort star award is rejected without saving. |
| A07 | Exception | The submitted level does not exist or belongs to another game. | The level is rejected and nothing is saved. |
| A08 | Exception | The game is unregistered. | Synchronization is rejected without saving. |

**When:** the player requests progress for an unregistered game.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A08, read alternative | Exception | The requested game is unregistered. | The request is rejected without returning or saving progress. |

#### Submit a score

Tests: [submit-score.use-case.spec.ts](application/scores/submit-score.use-case.spec.ts).

**When:** the player submits a result.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A09 | Happy path | A valid game or level result is 130 points and the confirmed previous record is 170; alternatively, the confirmation marks 130 as a new record. | The 130-point attempt is submitted for the correct player and scope. The confirmed score, achievement time and new-record status are returned. |
| A10 | Exception | A global game receives a level, a required level is omitted, the level is missing, or it belongs to another game. | The invalid level scope is rejected and no score is recorded. |
| Unknown score game | Exception | The result refers to an unregistered game. | The game is rejected and no score is recorded. |

#### Select a leaderboard

Tests: [query-leaderboard.use-case.spec.ts](application/leaderboard/query-leaderboard.use-case.spec.ts).

**When:** the game's leaderboard is requested.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A11 | Happy path / Exception | The game uses a global leaderboard or a leaderboard for an existing level belonging to that game. Invalid alternatives supply an unnecessary level, omit a required level, refer to a missing/foreign level, or name an unknown game. | Valid requests use and return the correct scope. Invalid requests are rejected before scores are consulted and return no leaderboard. |

#### Assign leaderboard positions

Tests: [get-leaderboard.use-case.spec.ts](application/leaderboard/get-leaderboard.use-case.spec.ts).

**When:** positions are assigned to the already ordered results supplied by the query.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A12 | Boundary | Two players have 120 points achieved at the same time; another player has 90 points. | Their positions are 1, 1 and 3. |
| A13 | Boundary | Two players have 120 points achieved at different times, supplied in achievement-time order. | They receive distinct positions: 1 and 2. |
| A14 | Boundary | No scores are recorded. | The leaderboard is empty. |
| Requested limit | Boundary | Ordered results are available and only one entry is requested. | The query receives limit 1 and one entry is returned. |
| Unavailable leaderboard | Exception | Reading the leaderboard fails. | The failure is propagated without returning a partial leaderboard. |

#### Read level definitions

Tests: [public-levels.use-cases.spec.ts](application/levels/public-levels.use-cases.spec.ts).

**When:** level definitions are listed for a game.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A15 | Happy path / Exception | Definitions exist for different games, or the requested game does not support levels. | A supported request uses the correct game and returns its prepared definitions without changing stored levels; an unsupported request is rejected before reading. |
| Unavailable level list | Exception | The level list cannot be read. | The failure is propagated without returning definitions or creating levels. |

**When:** a level definition is requested.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A16 | Happy path / Exception | The selected level exists or is missing. | Its definition is returned without changing stored levels, or its absence is reported without creating a level. |
| Unavailable level | Exception | The level definition cannot be read. | The failure is propagated without returning a definition or creating levels. |

#### Manage level definitions

Tests: [manage-levels.use-cases.spec.ts](application/levels/manage-levels.use-cases.spec.ts).

**When:** a valid level definition is created.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A17 | Happy path | A new level definition is supplied. | The definition is stored and returned. |

**When:** a level definition is replaced.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A18 | Happy path / Exception | The selected level exists alongside another level, or it is missing. | Only the selected definition is updated and returned; a missing level is rejected rather than created. The other level remains unchanged. |

**When:** a level definition is deleted.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A19 | Happy path / Exception | The selected level exists alongside another level, or it is missing. | Only the selected level is removed; a missing level is reported without modifying records. The other level remains unchanged. |
