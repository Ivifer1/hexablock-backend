# Change record: feat/sort-online-match

Status: APPROVED
<!-- Only a human may change this proposal's status. -->

Author: Ivifer Pita

Date: 2026-12-11

## Spec and traceability

The [online match proposal](../../specs/online-matches.md) separates the requested
game rules from the proposed API. No catalog ID has been assigned to this extension.
It reuses [public levels](../../specs/use-cases/UC-004-read-public-levels.md)
and [accepted friendships](../../specs/use-cases/UC-012-manage-friend-invitations.md).
Neither existing use case defines a multiplayer outcome.

## Problem

A personal best cannot represent a live score: undo may reduce a player's total.
Two independent clocks can also disagree about a last-second update. Give the
two participants one server-timed match with its own scores and a single result.
Do not change solo play, friendship management, progress, or ranking.

## Proposed design

Create one immutable challenge from the selected public Level and a server-issued
piece seed. Store both players and their scores together. The second ready action
schedules the start once. A player who runs out of moves or abandons loses
immediately, without losing their points. Compare scores only if both players
are still playing at the end of 180 seconds.

| Type | Kind | Layer | Responsibility |
| --- | --- | --- | --- |
| `Match`, `MatchPlayer` | Entity and player state | Domain | Enforce participation, readiness, score order, immediate loss and deadline comparison. |
| `MatchChallenge`, `MatchWindow` | Value objects | Domain | Keep the full immutable Level and seed, and the inclusive start and exclusive deadline. |
| `MatchId`, `MatchSeed`, `MatchRevision`, `ScoreSequence` | Value objects | Domain | Validate identities and integer ranges. Reuse `UserId`, `Score` and `Optional` for existing concepts. |
| `CreateMatch`, `ListMatches`, `GetMatch`, `ReadyMatch`, `ReportMatchScore`, `AbandonMatch` | Use cases | Application | Each executes one action for an authenticated account and returns application data. |
| `IMatchRepository`, `IMatchSeedSource` | Output ports | Application | Load participant-scoped matches, create once, conditionally replace a revision, and issue the shared seed. |
| `MatchesController`, request and response mappers | HTTP adapters | Adapters | Apply the existing JWT guard, validate inputs, call one use case and document the shared match response in OpenAPI. |
| `MongoMatchRepository`, match mapper and schema | Persistence adapter | Adapters | Store a complete match per document, including the level snapshot. Compare the expected revision on writes. |
| `MatchesModule`, `AppModule` | Composition root | Infrastructure | Bind repositories, clock, seed source and eligible game configuration; register the controller. |

### Admission and isolation

- Reuse `IFriendshipRepository.findById`, `Friendship.involves` and
  `Friendship.otherUserId` with the caller from the validated session. The friends
  response already supplies `friendshipId`. Reject pending friendships and unrelated
  callers. Check eligibility again before readying a waiting match.
- Use `ILevelRepository.findById` and the existing level mapping and validation
  rules. Only the configured game is eligible initially: `hexa-sort`. Later
  level replacement or deletion cannot change an existing challenge.
- Authorize every list, read and mutation against the stored participants.
  Never take the acting identity from a request body. Use the central
  `ErrorCode` and `HttpErrorFilter` mappings for new match errors.
- Inject no progress, personal-best or leaderboard writer. Return both scores
  to the participants, never to the public ranking.

### Time and concurrent updates

1. Read the participant's match and take the current time from `IClock`.
   Derive the phase from the stored window. If the deadline has arrived,
   settle the match before considering a new command. No scheduled job or
   continuously running process is needed.
2. Validate the command against that snapshot. A player's sequence orders
   **their** reports; a match revision orders **all** persisted transitions.
   A repeated ready, exact latest report or repeated abandonment is a no-op.
   Never replace a total with a maximum. Save a terminal total and close the
   match in the same write.
3. Write only if the stored revision still equals the expected revision.
   Increase it once per accepted change. A competing write invalidates the
   stale decision. Reload and re-evaluate against fresh server time, not the
   original timestamp. Bound retries outside the domain and return a conflict
   if contention persists. A late request cannot reopen a settled match.
4. Use the unique match ID for creation. If two requests insert the same ID,
   return existing state only for the same creator, friendship and level.
   A different request cannot replace or read the first challenge.

## Clean Architecture

Dependencies point inward: infrastructure → adapters → application → domain.
The existing `FriendsModule` and `LevelsModule` export their repository tokens.
The new module reuses those ports and the existing clock instead of querying
collections in use cases. The seed source is an injected adapter, not domain
randomness. No `TCell`, `TMove` or `TState` is needed: the server coordinates
participants, not board simulation. The client owns move replay and one undo.

## SOLID

- **SRP:** `Match` decides the result; the repository arbitrates concurrent writes.
- **OCP:** Eligibility is configured at composition. Match rules do not branch on a concrete game ID.
- **DIP:** Use cases depend on application ports, not NestJS, MongoDB or a system clock.
- **Trade-off:** Participant state shares a revision. Simultaneous writes may need a retry, but a result cannot combine incompatible versions of the two scores.

## Design patterns

| Pattern | Participants | Why here | Simpler alternative rejected |
| --- | --- | --- | --- |
| Repository | `IMatchRepository` → `MongoMatchRepository` | Keep conditional updates behind a business-facing contract. | An unconditional save loses a concurrent score or readiness change. |
| Adapter | `MatchesController`, match mappers, existing level encoders | Keep HTTP and storage shapes outside the domain. | Returning the entity directly exposes internal representation and couples the API to storage. |

## Extensibility and infrastructure independence

A second compatible game would add an eligibility registration and its level
bindings. It would not need another controller, match repository or outcome
algorithm. A different scoring rule would require its own design review.
Changing persistence replaces the repository adapter and wiring, not
`Match` or its use cases. This follows the [existing database design](../../adr/0001-mongodb-with-mongoose.md).

## Alternatives considered

HTTP polling reuses authenticated requests at the cost of delayed display of the
other score. Neither latency nor a client's local clock extends the time limit.
A socket adds connection management without resolving scoring conflicts.
A server-side engine could check moves, but it duplicates game logic. The
proposed server trusts declared totals and cannot detect a fabricated score.

## Test plan

Use focused Object Mothers and Testing APIs with a deterministic clock and seed.
Exercise the real HTTP boundary and isolated MongoDB for access and race tests.

| Spec element | Example test | Level |
| --- | --- | --- |
| Invitation | `should_reject_creation_when_friendship_is_pending` | Application |
| Immutable challenge | `should_keep_original_challenge_when_level_is_replaced` | Integration |
| Authentication | `should_deny_access_when_session_is_missing` | HTTP |
| Privacy | `should_hide_match_when_caller_is_not_a_participant` | HTTP |
| Countdown | `should_schedule_one_start_when_both_ready_concurrently` | MongoDB + HTTP |
| Clock | `should_keep_deadline_when_a_player_reconnects` | Application |
| Score order | `should_accept_a_lower_total_when_undo_advances_sequence` | Domain |
| Retries and isolation | `should_keep_both_scores_and_personal_records_when_the_leader_runs_out_of_moves` | Integration |
| Conflicts | `should_reject_changes_when_sequence_is_stale_or_reused` | Domain |
| No moves | `should_award_luis_immediately_when_ana_runs_out_of_moves_while_ahead` | Domain |
| Early result | `should_award_ana_when_luis_runs_out_of_moves_with_equal_scores` | Domain |
| Time limit | `should_keep_previous_total_when_report_arrives_at_deadline` | Domain |
| Tie | `should_draw_when_final_scores_are_equal` | Domain |
| Abandonment | `should_award_opponent_when_leader_abandons` | Domain |
| Concurrent scores | `should_award_luis_immediately_when_ana_reports_no_moves_after_his_score` | Application |
| Concurrent losses | `should_accept_only_one_loss_when_both_players_report_no_moves_concurrently` | MongoDB + HTTP |

## Open questions for the team

The [HTTP contract](../../specs/online-matches.md#proposed-http-contract) uses the
existing friendship ID. The three-second countdown precedes, and
does not shorten, the agreed 180 seconds. Invitation expiration and match-history
retention are not specified; this proposal introduces no automatic deletion.

## Implementation notes

The human-approved design is implemented in the match-specific folders of each
layer. The six HTTP routes share the existing bearer guard, error envelope and
level mapping. `MatchAccess` bounds optimistic updates to five attempts, each
with a fresh time and participant check. A stale report cannot overwrite another
player's ready action, score, or result. The deadline is derived from the start
instead of storing two independently mutable timestamps.

The shared JSON-number reader now tracks `sequence` alongside `score`, `bestScore`
and `stars`. It rejects fractional input that would otherwise round to an integer.
There are no dependency changes. Matches do not write progress or rankings. Match scores are self-reported, not verified by simulation.

## Delivery slices (2026-12-12)

The first delivery includes the final domain rules, application coordination,
ports and their unit scenarios. It does not register HTTP routes or MongoDB
adapters. The second delivery adds those adapters, wiring and integration tests.
The verification entries below describe the historical complete implementation;
they are not proof that either delivery slice has been checked independently.

This second delivery completes HTTP, MongoDB, composition and integration
coverage. Local checks for the first slice passed 282 tests, type checking,
lint and build. Checks for this second slice are recorded in its PR.

## Verification

### Immediate loss correction (2026-12-12)

Previously the match waited for both players to report no moves, so an exhausted
player could win on points. The corrected rule closes the match on the first
accepted terminal report. The existing revision check prevents a competing
report from overwriting the result. Time still takes precedence at the deadline.
No request fields, response fields or persistence formats changed.

- Before the correction, four focused unit tests and two HTTP tests failed.
  The first terminal report left the match open, and two simultaneous terminal
  requests both returned 200 instead of one 200 and one 409.
- After the correction, all 28 focused unit and 14 focused HTTP examples passed.
  These include both players losing while ahead, behind, tied or scoreless,
  both orders of concurrent terminal reports and both deadline winners.
  Full local runs passed: 191 unit, 21 architecture, 40 integration, 20 Sort
  seed and 24 Fit seed tests. Type checking, lint and an isolated build passed.
- Isolated tests detected seven broken rules: delayed closure, ignoring either
  player's loss, dropping points, reversing the deadline winner, missing
  a draw and reopening play. Reordering equivalent checks passed both focused suites.

### Initial implementation (2026-12-11)

- Before implementation the two initial unit suites could not resolve the new
  modules. Ten HTTP scenarios returned 404 because the routes did not exist.
- Focused coverage: 17 unit examples and 13 HTTP scenarios, including a deterministic
  race where one report arrives before the deadline but its retry is too late.
- Full local checks: `npm test` (180), `npm run test:architecture` (21),
  `npm run test:integration` (39), `npm run test:seed` (20), and
  `npm run test:seed:fit` (24). MongoDB runs used local disposable instances.
  `npm run typecheck`, `npm run lint` and `npm run build` passed.
- Isolated mutations caught 21 broken rules, including removal of the JWT guard,
  the revision condition and exact numeric parsing. The stars regression uses Fit:
  Sort always rejects two stars, which initially masked a broken numeric check.
  Equivalent arithmetic for the 180-second interval passed both focused suites.
- These are local checks, not evidence of deployment, independent review, or
  two-device play.

## AI usage

Codex assisted with the proposal, implementation, test fixtures and local
verification. The human chose the competition rules and approved the design.
See the [usage log](../../../AI_USAGE.md) for scope and limitations.
