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

## Application

| Subject | Test file | Observable rules |
| --- | --- | --- |
| Progress | [player-progress.use-cases.spec.ts](application/progress/player-progress.use-cases.spec.ts) | Read, list and synchronize player progress. |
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
