# Online matches: a three-minute Hexa Sort challenge

Status: PROPOSED

Two friends play on separate boards with the same starting conditions.
**Running out of moves ends the match immediately.** The player keeps their
score but loses, even when ahead. Only matches that reach the deadline are
decided by score.

This extension is implemented but its recorded formal proposal status remains unchanged. It is not a new requirement from the course brief. The rules and [implemented HTTP contract](#implemented-http-contract) below describe the current backend; the [backend design record](../ai/change-records/feat__sort-online-match.md) preserves its design history.

## Agreed game rules

**Preconditions:** Both players are signed in and are accepted friends. The
challenge uses a public Hexa Sort definition as a starting configuration, not
as an objective to reach.

1. One player invites the other. Both receive the same fixed board configuration
   and piece-source seed. A later edit to the published level cannot change the match.
2. The invitee accepts. Both players mark themselves ready. Only then does the
   server schedule a common countdown, start time and deadline.
3. Each player plays independently for up to **180 seconds** from that start.
   A pause does not stop time. The usual single undo remains available.
4. Each player's latest accepted total replaces their previous total, including
   a lower score after an undo. The server does not add totals together.
5. If both players are still playing at the deadline, the higher accepted score
   wins. Equal scores produce a draw.
   Neither player can change the result.

### Alternatives and failures

| At step | Event | Observable result |
| --- | --- | --- |
| 1–5 | Missing session or an unrelated player attempts access | No private match data is returned. The caller cannot change either score. |
| 1 | The friendship is pending or the selected level is unavailable | No challenge is created. |
| 2 | One player is not ready | Neither board may start. There is no running competition clock. |
| 3 | A player reconnects before the deadline | They recover the same challenge, current scores and original times. A disconnect is not an abandonment. |
| 3–4 | A player reports running out of moves before the deadline | The server saves their final total and immediately awards the match to the opponent, regardless of either score. |
| 3–4 | A player explicitly abandons | That player loses regardless of the totals. Both players keep their current scores. |
| 4 | A delayed update arrives out of order | It cannot overwrite a newer total or reopen a finished board. |
| 5 | A new score arrives at or after the deadline | The last accepted total stands, even if nobody polled at the deadline. |

**Example:** Ana runs out of moves with 90 points while Luis has 85. Luis wins
immediately, and both scores remain visible. If both players instead reach the
deadline with those same scores, Ana wins.

**Isolation:** No outcome writes personal progress, a personal best or a global
or friends leaderboard entry. The server adjudicates submitted totals and time,
not moves. Move simulation and anti-cheat verification are outside this proposal.

## Implemented HTTP contract

All paths are relative to `/api/v1`. Every operation requires a bearer token.
The authenticated account identifies the actor. Clients poll rather than open a
socket. Only the two participants may read or change their match.

| Method and path | Request | Success |
| --- | --- | --- |
| `POST /matches` | `{ matchId, friendshipId, levelId }` | `201` with the match. A retry with the same creator, ID and inputs returns the existing match. |
| `GET /matches` | None | `200 { matches: [...] }` with the caller's waiting, countdown and playing matches, including invitations. |
| `GET /matches/{id}` | None | `200` with the current match, including a final result. Reconnection uses this read. |
| `PUT /matches/{id}/ready` | None | `200` with the match. The invitee's ready action also accepts the invitation. Repeating readiness never restarts the countdown. |
| `PUT /matches/{id}/score` | `{ sequence, score, finished, board? }` | `200` with the match. `finished: true` reports no moves left, saves the final total and closes the match with the opponent as winner. |
| `PUT /matches/{id}/abandon` | None | `200` with the final match. Repeating the same abandonment does not change the result. |

The creator supplies a unique UUID as `matchId` and selects a `friendshipId`
from [the friends response](friendships.md).
The server resolves the other participant; the client never supplies an actor
or opponent account ID. The selected `levelId` must identify a public Sort
definition. Match creation does not automatically mark the creator ready.

### Match returned to both players

| Field | Meaning |
| --- | --- |
| `id`, `revision` | Match UUID and nonnegative version of persisted state. Clients ignore older versions. |
| `level`, `seed` | Full [public level](use-cases/UC-004-read-public-levels.md) snapshot and a shared integer from 1 to 2,147,483,647. The match seed takes precedence over an optional level seed. The solo target is not a victory condition. |
| `serverNow`, `startsAt`, `deadlineAt` | UTC ISO 8601 timestamps. Until scheduled, the last two are `null`. The second ready action schedules a three-second countdown. The deadline is exactly 180 seconds after the start. |
| `status` | `waiting`, `countdown`, `playing` or `finished`. Time alone can change the displayed phase even without a new score. |
| `players` | Two entries, creator first: `{ userId, ready, sequence, score, finished, abandoned, board }`. Both start at sequence and score zero, with all flags false and `board: null`. |
| `winnerId` | Winning account ID or `null`. Only a finished match with no winner is a draw. |

Optional `board` is absent, `null`, or `{ cells: [{ key, tokens }] }`. Omission and `null` mean no snapshot. Limits are 64 cells, unique nonempty cell keys up to 16 characters, and at most 32 nonempty tokens per cell, each up to 24 characters. Unknown fields are rejected. Responses return each participant's accepted snapshot or `null`; snapshots do not prove legal gameplay.

Ready and abandon accept an absent body or `{}` without extra fields.

Scores are nonnegative safe integers. Each participant submits increasing positive
safe-integer sequence numbers. An exact repeat of their most recent accepted
submission (same score, finished flag and board) returns current state, including a retried final submission. Reading/applying it may still persist a deadline closure. Reusing that sequence with different data or sending an older one is
a conflict. A new total is accepted only while that player's board is live and
server time is in `[startsAt, deadlineAt)`. If two terminal reports race, only
the first committed report counts. The other receives `409`. Rejected requests
never replace a score or change the winner.

Use the [standard error envelope](api-contract.md): `400` for invalid input,
`401` for a missing or invalid session, `403` for an ineligible friendship,
`404` for an unavailable challenge or a missing/inaccessible match, and `409`
for conflicting identities, sequences or lifecycle transitions. Do not reveal
another match's participants in an error.

## Operational boundaries

The server rechecks friendship before a new ready action. After the countdown is
scheduled, the stored participants keep access to the match even if the friendship
changes. No automatic expiration policy exists for unanswered invitations or
completed records. A read or command settles an expired match without a scheduled job.
Concurrent changes retry against fresh state up to five attempts in total; a
conflict after that limit returns `409`. Poll the match by ID to refresh its state.
