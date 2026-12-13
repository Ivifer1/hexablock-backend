# Entity model (glossary) — backend

Status: Draft. Structure and relations remain a team decision (ADRs + class diagram).
The descriptions below reflect implemented backend concepts; updating this glossary does not grant formal approval.

| Term | Meaning |
| --- | --- |
| User | Account identity, username, password hash, role and creation date; public registration creates a player. Hashing and token issuance use application ports. |
| Session / Token | Authentication proof issued at registration/sign-in. JWT encoding and verification are adapter details, not a persisted domain session entity. |
| GameId | Identifier of a variant (hexa-lines, hexa-fit, hexa-sort, hexa-merge, hexa-relic, future ones). |
| Progress | Retained progress per user and GameId, with either a global best count or per-level progress. It is separate from leaderboard personal-best storage. |
| LevelProgress | One level's retained completion flag, stars and best score, combined without discarding previously earned progress. |
| Score | A nonnegative safe-integer value for an attempt or retained best; it is not a whole submission or storage record. |
| RankingScope | A GameId plus an optional LevelId, distinguishing game-wide and per-level rankings. |
| PersonalBest | A player, RankingScope, Score and AchievedAt. Equal or lower attempts preserve the record; only higher attempts replace it and the time. |
| AchievedAt | Validated achievement time retained with the personal best. |
| Leaderboard | An application read result, not a separately stored record. Candidates contain public Username, Score and AchievedAt; application assigns competition ranks from score/time ties. |
| Level | A definition with SchemaVersion, LevelId, GameId, LevelNumber/order, LocalizedName, BoardDefinition and a typed ILevelSection. There is no common difficulty property in the implemented model. |
| BoardDefinition | Level topology identifier and explicit coordinates for the board's cells. Topology strategies support common validation. |
| ILevelSection | Immutable typed variant-owned level data, identified by a section key; external JSON is decoded by adapters. |
| Friendship | A unique relationship between two users, with requester/addressee identities, pending or accepted status, creation time and optional acceptance time. |
| Leaderboard audience | An application policy selecting the global population or the requester plus accepted friends before ranking and limiting. |
| Match | An online challenge between two participants, with captured level/seed, readiness, a shared time window, current scores and a final result. Separate from personal progress and personal-best storage. |
| MatchChallenge | The captured level definition and shared MatchSeed; later public-level edits do not change this challenge. |
| MatchPlayer | A participant's readiness, current score, accepted report sequence, finished/abandoned flags and optional board snapshot. |
| MatchRevision | Persisted match version used for revision-checked replacement, distinct from each player's report sequence. |
| ScoreSequence | Increasing player report number; an identical latest report is idempotent, while conflicting or older reports are rejected. |
| BoardSnapshot | Validated cell keys and token lists supplied with an online report; transport/state retention, not proof of legal moves. |
| Optional | Explicit presence/absence in inner contracts, including a ranking's optional level. |

## Boundaries and references

- Domain definitions: [`src/domain`](../../src/domain/README.md).
- Progress models, the shared game catalog, public ranking projections and scope coordination: [`src/application`](../../src/application/README.md).
- HTTP and stored shapes are mapped by adapters; they are not the domain model. See the [API contract](api-contract.md) and [level format](level-format.md).
- MongoDB stores game-wide personal bests with an explicit null level; the domain represents absence with `Optional<LevelId>`.
