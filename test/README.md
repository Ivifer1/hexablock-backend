# Backend test cases

This catalogue explains the reviewed domain and application scenarios in business terms.
Each section states a common **When** above its **Case / Type / Given / Then** table.
`D` identifies a domain case and `A` an application case; a row can cover several concrete tests.
These identifiers are navigation aids, not a test count or a claim of complete backend coverage.

## Run and review

From the backend repository, with dependencies installed:

```sh
npm test
npm run typecheck
npm run lint
```

To run one group, pass its linked test file to Vitest. For example:

```sh
npx --no-install vitest run test/domain/scores/personal-best.spec.ts
```

Read the clean scenario first, then its Testing API and Object Mother when preparation details
are needed. See the [test support guide](support/README.md) for responsibilities and file layout.

## Domain

### Personal best

Tests: [personal-best.spec.ts](domain/scores/personal-best.spec.ts).

**When:** the player records a new result.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D01 | Boundary | The player has no personal best and achieves 0 points. | The first record is 0 points with the result's achievement time. |
| D02 | Happy path | The record is 120 points; the player later achieves 130. | The record becomes 130 with the new achievement time; player, game and level remain associated with it. |
| D03 | Boundary | The record is 120 points; the player later achieves another 120. | The score and original achievement time remain unchanged. |
| D04 | Happy path | The record is 120 points; the player later achieves 80. | The record remains 120 with its original achievement time. |

### Combine progress from two devices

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

### Board definition

Tests: [board.spec.ts](domain/levels/board.spec.ts).

**When:** a level definition is validated.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D10 | Happy path / Exception | The board is a single cell, connected cells or separated groups, using the registered topology. | Connected boards are accepted; separated boards are rejected. Examples include axial adjacency, diagonal adjacency and another registered topology. |
| D11 | Exception | The board is empty or contains a repeated cell. | The definition is rejected. |

### Fit pieces

Tests: [fit-pieces.spec.ts](domain/levels/fit-pieces.spec.ts).

**When:** a Fit level definition is validated.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D12 | Happy path / Exception | Pieces have distinct names, no pieces are supplied, or a name is repeated. | A valid piece collection is accepted; missing or repeated pieces are rejected. The documented multi-piece example is also accepted. |
| D13 | Happy path / Exception | A piece is connected and includes its origin, or is empty, repeats cells, omits its origin, has incompatible dimensions or is disconnected. | The valid shape is accepted; each invalid shape is rejected. |
| D14 | Happy path / Exception | The total piece area equals, is smaller than or is larger than the board area. | Equal areas are accepted; unequal areas are rejected. This does not prove that the puzzle has a solution. |

### Fit star thresholds

Tests: [fit-stars.spec.ts](domain/levels/fit-stars.spec.ts).

**When:** a Fit level definition is validated.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D15 | Happy path / Boundary | There are no additional thresholds, one valid 2- or 3-star threshold, or both with the 3-star limits no easier than the 2-star limits. | The definition is accepted, including equal limits and limits supplied out of order. Examples use 2 stars at 6 moves / 90 seconds and 3 stars at 3 moves / 30 seconds. |
| D16 | Exception | An additional award is 1 or 4 stars, an award repeats, more than two thresholds are supplied, a move/time limit is non-positive, or 3 stars are easier to obtain than 2. | The definition is rejected. |

### Sort definition

Tests: [sort-definition.spec.ts](domain/levels/sort-definition.spec.ts).

**When:** a Sort level definition is validated.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D17 | Happy path / Boundary / Exception | The clearing goal is 1 or 0 stacks; available piece types are distinct, missing, only one, or repeated. | The goal of 1 and at least two distinct types are accepted. Goal 0, fewer than two types and any repeated type are rejected. The documented valid example is also accepted. |
| D18 | Boundary / Exception | Initial stack-height ranges are 1-1, 1-9 or 9-9, or instead include 0, reach 10, or have a minimum above the maximum. | The valid ranges are accepted; each invalid range is rejected. |

Piece types here are game identities, not visual palette values.

## Application

### Read player progress

Tests: [read-progress.spec.ts](application/progress/read-progress.spec.ts).

**When:** the player requests progress for a game or lists their saved game progress.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A01 | Boundary | A score-based game has never been played. | The returned score is 0, with no achievement time; reading does not save or change progress. |
| A02 | Boundary | Fit or Sort has never been played. | No level progress or global score is returned; reading does not save or change progress. |
| A03 | Happy path | Saved progress includes a score of 120 for one game and a completed Fit level with 2 stars / 90 points. | A game request returns its corresponding progress; listing returns both games. Saved values and dates remain unchanged. |

### Synchronize player progress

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

### Submit a score

Tests: [submit-score.use-case.spec.ts](application/scores/submit-score.use-case.spec.ts).

**When:** the player submits a result.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A09 | Happy path | A valid game or level result is 130 points and the confirmed previous record is 170; alternatively, the confirmation marks 130 as a new record. | The 130-point attempt is submitted for the correct player and scope. The confirmed score, achievement time and new-record status are returned. |
| A10 | Exception | A global game receives a level, a required level is omitted, the level is missing, or it belongs to another game. | The invalid level scope is rejected and no score is recorded. |
| Unknown score game | Exception | The result refers to an unregistered game. | The game is rejected and no score is recorded. |

### Select a leaderboard

Tests: [query-leaderboard.use-case.spec.ts](application/leaderboard/query-leaderboard.use-case.spec.ts).

**When:** the game's leaderboard is requested.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A11 | Happy path / Exception | The game uses a global leaderboard or a leaderboard for an existing level belonging to that game. Invalid alternatives supply an unnecessary level, omit a required level, refer to a missing/foreign level, or name an unknown game. | Valid requests use and return the correct scope. Invalid requests are rejected before scores are consulted and return no leaderboard. |

### Assign leaderboard positions

Tests: [get-leaderboard.use-case.spec.ts](application/leaderboard/get-leaderboard.use-case.spec.ts).

**When:** positions are assigned to the already ordered results supplied by the query.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A12 | Boundary | Two players have 120 points achieved at the same time; another player has 90 points. | Their positions are 1, 1 and 3. |
| A13 | Boundary | Two players have 120 points achieved at different times, supplied in achievement-time order. | They receive distinct positions: 1 and 2. |
| A14 | Boundary | No scores are recorded. | The leaderboard is empty. |
| Requested limit | Boundary | Ordered results are available and only one entry is requested. | The query receives limit 1 and one entry is returned. |
| Unavailable leaderboard | Exception | Reading the leaderboard fails. | The failure is propagated without returning a partial leaderboard. |

### Read level definitions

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

### Manage level definitions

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

## Scope and separate checks

- Business unit scenarios exercise real models and use cases with external ports replaced by test doubles.
  A prepared persistence answer proves that the application handles that answer, not that MongoDB
  retains maxima, filters by game, orders records or enforces indexes correctly.
- Representation, defensive-copy and contract checks are retained alongside the business stories or in
  `technical/`; they are not all additional business rules. The catalogue does not enumerate every
  technical example or turn each table row into exactly one automated test.
- Integration and architecture tests are separate. Their existing scenarios were not restyled by this
  business-test refactoring; this catalogue does not certify complete integration coverage.
- A backend leaderboard test does not demonstrate a leaderboard screen in the mobile application.

Run the separate suites explicitly when reviewing those boundaries:

```sh
npm run test:architecture
npm run test:integration
npm run test:seed:fit
npm run test:seed
```

`npm test` selects domain, application and retained technical suites. Integration uses disposable
resources; see its [setup guide](integration/README.md). No live service or real player data is needed.

## Folder guides

- [application/](application/README.md)
- [architecture/](architecture/README.md)
- [bootstrap/](bootstrap/README.md)
- [domain/](domain/README.md)
- [integration/](integration/README.md)
- [support/](support/README.md)
- [technical/](technical/README.md)
