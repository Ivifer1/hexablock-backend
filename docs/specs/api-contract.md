# REST API contract

The agreement between `hexablock-backend` and `hexablock-client` (brief, section 5.2). The OpenAPI (Swagger)
documentation generated from the code must match this contract; when one changes, the other changes in the same PR.

## Conventions

- Base path: `/api/v1`. `GET /health` stays outside it. When enabled, `/docs` and `/docs-json` are also outside the API prefix and show only the implemented routes.
- JSON in and out. Field names in `camelCase`.
- Authentication: `Authorization: Bearer <accessToken>` on the routes marked 🔒. 🔑 means admin only.
- Every variant is addressed by its `gameId` (`hexa-lines`, `hexa-fit`, `hexa-sort`, `hexa-merge`, `hexa-relic`). No route names a
  variant: a new variant is a new `gameId`, not a new route.
- Each `gameId` is registered once with independent progress behavior and ranking scope. **Best-score progress and
  game-wide ranking** apply to `hexa-lines`, `hexa-merge` and `hexa-relic`; **level progress and per-level ranking** apply to
  `hexa-fit` and `hexa-sort`. An unknown `gameId` returns `404`.
- Dates are ISO 8601 strings in UTC.

## Errors

Every error has the same shape:

```json
{
  "statusCode": 409,
  "error": "Conflict",
  "message": "Username already taken",
  "path": "/api/v1/auth/register",
  "timestamp": "2026-11-04T18:00:00.000Z"
}
```

Validation errors (`400`) add `details`, one entry per invalid field:

```json
{ "statusCode": 400, "error": "Bad Request", "message": "Invalid request",
  "details": [{ "field": "password", "message": "must have at least 8 characters" }],
  "path": "/api/v1/auth/register", "timestamp": "2026-11-04T18:00:00.000Z" }
```

| Code | When |
|---|---|
| `400` | Invalid body or query, including a level that breaks the [level format](level-format.md) rules |
| `401` | Missing, invalid or expired token; wrong credentials |
| `403` | Valid token without the required role or permission for the requested relationship/match action |
| `404` | Resource or `gameId` not found |
| `409` | Duplicate username, level/order or friendship; incompatible match state or conflicting/stale report |
| `429` | Authentication admission quota or in-flight limit reached |

## Endpoints

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `POST` | `/auth/register` | | Create a user |
| `POST` | `/auth/login` | | Get an access token |
| `GET` | `/auth/me` | 🔒 | Current user |
| `GET` | `/progress` | 🔒 | Progress of the current user in every variant |
| `GET` | `/progress/{gameId}` | 🔒 | Progress in one variant |
| `PUT` | `/progress/{gameId}` | 🔒 | Sync progress in one variant |
| `POST` | `/scores` | 🔒 | Submit a score |
| `GET` | `/leaderboard/{gameId}` | 🔒 | Leaderboard of a variant or a level |
| `GET` | `/levels` | | Levels of a variant |
| `GET` | `/levels/{id}` | | One level |
| `POST` | `/levels` | 🔑 | Create a level |
| `PUT` | `/levels/{id}` | 🔑 | Replace a level |
| `DELETE` | `/levels/{id}` | 🔑 | Delete a level |
| `GET` | `/friends` | 🔒 | Accepted friends and pending invitations |
| `POST` | `/friends/invitations` | 🔒 | Invite a player by username |
| `POST` | `/friends/invitations/{friendshipId}/accept` | 🔒 | Accept an incoming invitation |
| `POST` | `/friends/invitations/{friendshipId}/decline` | 🔒 | Decline an incoming relationship |
| `DELETE` | `/friends/{friendshipId}` | 🔒 | Remove a relationship involving the caller |
| `POST` | `/matches` | 🔒 | Create or replay an online challenge invitation |
| `GET` | `/matches` | 🔒 | List the caller's open matches |
| `GET` | `/matches/{id}` | 🔒 | Read one participant's match |
| `PUT` | `/matches/{id}/ready` | 🔒 | Mark the caller ready |
| `PUT` | `/matches/{id}/score` | 🔒 | Report the caller's sequenced score and optional board |
| `PUT` | `/matches/{id}/abandon` | 🔒 | Abandon the caller's match |

### Auth

Users register with a username and a password; there is no email. Passwords are stored hashed, never in plain text.
Roles: `player` (default) and `admin`. The first admin is created by a setup script, never through the API.


### Authentication admission

Login and registration share one in-memory limiter per application instance:
- At most **5 admitted attempts per validated username and route** in any rolling 60 seconds.
- At most **30 admitted attempts globally** across both routes in any rolling 60 seconds.
- At most **2 authentication operations in flight**, until actual work settles even on failure.

Successes and failures count equally. Rejected attempts never extend a window or start a use case.
Malformed credentials retain `400` and do not start hashing or consume quota. Admission rejection
returns the standard `429 Too Many Requests` envelope with `Retry-After` in positive whole seconds:
remaining blocking window time, or a 1-second hint when only concurrency is full. This is not a
completion promise. Browsers can read the header through CORS; other routes and preflight are unchanged.

Keys use the validated lowercase username, never forwarded IP headers; proxy trust is unchanged.
The global window also bounds active username buckets to at most 30. Counters reset on restart and
are not shared across instances. An attacker can exhaust the global quota for everyone; this
availability tradeoff bounds work on the current instance without a distributed store. Scaling to
multiple instances requires shared admission control. No new dependency or credential policy is added.

#### `POST /auth/register`

```json
{ "username": "ivifer", "password": "correct-horse" }
```

- `username`: 3–20 characters, lowercase letters, digits and `_`. Unique.
- `password`: at least 8 characters (an emoji counts as one).

`201`:

```json
{
  "user": { "id": "6730f1c2a1b2c3d4e5f60718", "username": "ivifer", "role": "player" },
  "accessToken": "<jwt>",
  "expiresIn": 604800
}
```

`expiresIn` is in seconds (default 7 days, configurable up to 30 days). Errors: `400`, `409` (username taken), `413`, `429` (authentication admission).

#### `POST /auth/login`

Same body as register. `200` with the same response. Errors: `400`, `401` with the message `Invalid credentials`
whether the username or the password is wrong, so the API does not reveal which usernames exist.
An admission rejection returns `429` and `Retry-After`; oversized bodies retain `413`.

#### `GET /auth/me` 🔒

`200`: `{ "id": "...", "username": "ivifer", "role": "player" }`. Errors: `401`.

### Progress

One progress entry per user and `gameId` (brief, section 5.2).

```json
{
  "gameId": "hexa-fit",
  "bestScore": null,
  "levels": {
    "fit-001": { "completed": true, "stars": 3, "bestScore": 120 },
    "fit-002": { "completed": false, "stars": 0, "bestScore": 0 }
  },
  "updatedAt": "2026-11-04T18:00:00.000Z"
}
```

- Best-score variants use `bestScore` (nonnegative safe integer) and leave `levels` empty.
- Level variants use `levels`, keyed by level id; `bestScore` is `null`. `stars` (0–3) is used by variants with stars
  (Hexa Fit) and stays `0` otherwise.

#### `GET /progress` 🔒

`200`: `{ "items": [ <progress>, ... ] }`, one item per variant with saved progress. Errors: `401`, `500`.

#### `GET /progress/{gameId}` 🔒

`200`: the progress. A variant never played returns an empty progress (`bestScore` `0` or `null`, `levels` `{}`),
not `404`, and has `updatedAt: null`. Errors: `401`, `404` (invalid or unknown `gameId`), `500`.

#### `PUT /progress/{gameId}` 🔒

Body: the progress without `gameId` and `updatedAt`. Undocumented fields are rejected. Scores must be nonnegative safe integers (maximum 9007199254740991). The server **merges** it with the stored one and keeps the best
value of every field, so syncing from an offline device never loses a record:

- `bestScore` = max of both.
- Per level: `completed` = either is true; `stars` = max; `bestScore` = max.
- Levels missing from the body are kept.

`200`: the merged progress. The server assigns `updatedAt` in UTC when it creates or improves the saved
record. A valid sync that leaves progress unchanged keeps the existing timestamp. Errors: `400`
(invalid values or a level ID that does not belong to `gameId`), `401`, `404` (invalid or unknown
`gameId`), `413` (oversized request), `500` (unexpected error or unconfirmed write). An invalid or unknown game is checked before field validation; malformed JSON is rejected by the existing parser.

### Scores and leaderboard

The leaderboard keeps **one entry per user**: their best score. A higher score is better; each variant's scoring
policy produces the number. Ties are ranked by who reached the score first.

#### `POST /scores` 🔒

```json
{ "gameId": "hexa-fit", "levelId": "fit-001", "score": 120 }
```

- The bearer token identifies the player. The body accepts only `gameId`, `score` and optional `levelId`; identity
  and achievement time are never client-supplied.
- `levelId` is required for level-ranked variants and must be absent for game-wide rankings. It must belong to
  `gameId` at submission time.
- `score`: an exact, nonnegative safe integer from this single attempt; the server does not coerce strings,
  fractions, nulls or rounded JSON numbers.

`201` for a level ranking: `{ "gameId": "hexa-fit", "levelId": "fit-001", "score": 120, "personalBest": true }`.
For game-wide ranking, `levelId` is omitted: `{ "gameId": "hexa-lines", "score": 120, "personalBest": true }`.
Request `score` is the result of the current attempt. Response `score` is the retained personal best.
`personalBest` is true when this submission creates or strictly improves the record. Equal or lower results
do not change when the best score was achieved. For example, submitting 80 with a record of 120 returns
`score: 120` and `personalBest: false`. Errors: `400` (invalid fields or level membership), `401`, `404` (unknown
game), `413` (oversized body) and `500` (unexpected error or unconfirmed save).

#### `GET /leaderboard/{gameId}?audience=&levelId=&limit=` 🔒

- `levelId`: required for level variants (leaderboard per level), absent otherwise.
- `audience`: `global` (default) or `friends`. Friends scope includes the requester and accepted friends only; pending invitations are excluded. Filtering happens before ranking and limiting. The response shape below is unchanged and does not include `audience`.
- `limit`: one decimal integer from 1–100, default 10 only when omitted; leading zeroes are allowed.
- Both ranking types require a bearer session. Unknown query fields, repeated scalars and blank values return 400.
- Higher scores come first, then earlier achievement times. Exact score/time ties share competition ranks (1, 1, 3).
- Only current public usernames, scores, dates and ranks are returned. A missing or invalid selected user fails the entire read.
- A valid empty ranking returns `entries: []`; game-wide responses omit `levelId`. Reads never create or change scores or indexes.

`200`:

```json
{
  "gameId": "hexa-fit",
  "levelId": "fit-001",
  "entries": [
    { "rank": 1, "username": "ivifer", "score": 120, "achievedAt": "2026-11-04T18:00:00.000Z" }
  ]
}
```

Errors: `400` (invalid query, malformed game ID or missing/foreign level), `401`, `404` (unknown game), `500` (read failure).

The separate non-unique read index is `{ gameId: 1, levelId: 1, score: -1, achievedAt: 1, userId: 1 }`
with simple collation (`leaderboard_order`). Provision it outside request handling; automatic index creation is disabled.
Retain the existing personal-best uniqueness index. Internal user IDs stabilize a limited prefix but never break a rank tie.

### Friends and invitations 🔒

All friendship operations derive the actor from the bearer session; no administrator role is required.

- `GET /friends` returns `200 { friends, incomingRequests, outgoingRequests }`.
- `POST /friends/invitations` accepts only `{ "username": "other_player" }` and returns `201` with a relationship summary.
- Each summary contains `friendshipId`, the other player's `username`, `status`, `createdAt` and `acceptedAt` (ISO dates; `acceptedAt` is `null` while pending).
- Accept returns `200 { friendshipId, status, acceptedAt }`; only the invitation recipient may accept.
- Decline is restricted to the recipient and removes the relationship; removal by ID permits either participant. Both return `204` without a body.
- Errors include `400` invalid input/self-invitation, `401` no valid session, `403` forbidden actor, `404` missing user/relationship and `409` duplicate relationship or repeated acceptance.

### Online matches 🔒

These routes implement the online Sort extension, not an additional course requirement. The [online-match proposal](online-matches.md) records its game rules; its formal status remains unchanged. The current request/response details below follow the implemented mappers, including board snapshots.

- Creation accepts only `{ matchId, friendshipId, levelId }`. The caller must belong to an accepted friendship and select an existing eligible Sort level. The match captures the level definition and one shared seed; later edits to the public level do not replace that challenge.
- Creation returns `201`; an identical invitation replay returns the existing match. Listing returns `200 { matches: [...] }`; a single read/action returns `200` with the match view. Only participants may access a match.
- Ready and abandon accept no body or `{}`. Both players must be ready before the common countdown/start/deadline is scheduled. Playing lasts up to 180 seconds; pausing does not stop server time.
- Score reports accept `{ sequence, score, finished, board? }`: `sequence` is an exact safe integer at least 1, `score` an exact nonnegative safe integer and `finished` a boolean. Reports replace the player's current total; they do not add to it. A lower total after undo is allowed.
- Optional `board` is `null` or `{ cells: [{ key, tokens }] }`; omission means no snapshot. Maximum 64 cells, unique nonempty keys up to 16 characters, and up to 32 nonempty tokens per cell, each at most 24 characters. Unknown fields are rejected.
- A repeated sequence is idempotent only for the same score, finished flag and board data. Conflicting or older reports cannot overwrite newer state.
- `finished: true` reports no moves left: the opponent wins immediately, even with a lower score. Abandonment also loses; if both players reach the deadline, accepted scores decide the winner or draw.
- Reports do not write personal progress, personal bests or global/friends leaderboard entries. The server adjudicates submitted totals and time; it does not simulate moves or certify fair play.
- A match view contains `id`, `revision`, `serverNow`, captured `level`, `seed`, `startsAt`, `deadlineAt`, `status`, `players` and `winnerId`. Status is `waiting`, `countdown`, `playing` or `finished`; times and winner may be `null`. Each player exposes `userId`, `ready`, `sequence`, `score`, `finished`, `abandoned` and `board` (snapshot or `null`).
- Reads may settle a match whose deadline has expired. Updates use revision checks with bounded retries; reads are not a promise of zero writes. Errors include `400` invalid payload, `401` session failure, `403` forbidden friendship action, `404` unavailable level/match or hidden non-participant match, and `409` incompatible state/report.

### Levels

Levels follow the [level format](level-format.md). Reading is public, so the app can load levels before login;
writing is admin only. The write routes check the current stored role; a deleted account receives `401`,
and a current non-admin receives `403`, regardless of the token's role claim. Before a valid write,
the API checks for the required unique `{ gameId: 1, order: 1 }` index. If readiness cannot be verified it
returns a generic `500` without writing. Public reads do not check or provision this index.

#### `GET /levels?gameId=`

`200`: `{ "items": [ <level>, ... ] }` ordered by `order`; a supported game with no stored levels returns
`{ "items": [] }`. A missing, malformed, or repeated `gameId` yields `400`; an unknown game or a game that
does not support levels yields `404`.

#### `GET /levels/{id}`

`200`: the level. A malformed or non-existent level ID yields `404`.

#### `POST /levels` 🔑

Body: a level. `201`: the stored level. Errors: `400` (invalid format), `401`, `403`, `409` (duplicate ID or occupied order), `500` (write readiness unavailable).

#### `PUT /levels/{id}` 🔑

Body: the full level; its `id` must equal the path `id`. `200`: the stored level. Errors: `400`, `401`, `403`, `404`, `409` (occupied order), `500` (write readiness unavailable).

#### `DELETE /levels/{id}` 🔑

`204` with no body. Errors: `401`, `403`, `404` (unknown or malformed ID), `500` (write readiness unavailable).
