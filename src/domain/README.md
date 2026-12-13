# Layer 1 — Domain (Entities)

Business values, entities and rules, independent of HTTP, NestJS and MongoDB.

## Current responsibilities

| Area | Examples | Responsibility |
| --- | --- | --- |
| Users | `User`, `UserId`, `Username`, `Password`, `PasswordHash` | User identity and validated credential values; hashing and token issuance are external |
| Levels | `Level`, `BoardDefinition`, `LevelValidator` | Common level invariants and validation through registered section/topology strategies |
| Variant sections | `HexaFitSectionValidator`, `HexaSortSectionValidator` | Variant-owned level rules without variant conditionals in the common validator |
| Topology | `IBoardTopology`, `HexAxialTopology` | Board connectivity and coordinate semantics for level validation |
| Progress | `Progress`, `LevelProgress` | Retained player progress and its values |
| Scores | `PersonalBest`, `RankingScope`, `Score`, `AchievedAt` | A retained best per player and game/level; only a higher score replaces its value and achievement time |
| Friendships | `Friendship`, `FriendshipId`, `FriendshipStatus` | Invitation participants, acceptance and relationship state |
| Online matches | `Match`, `MatchPlayer`, `BoardSnapshot` | Readiness, common time window, sequenced scores, board snapshots, abandonment and final results |
| Shared values | `Count`, `Optional`, `DomainError`, `ErrorCode` | Validated counts, explicit absence and business failures |

Online matches retain their own current scores, including lower totals after undo. Running out of moves causes an immediate loss; a deadline result compares accepted scores. Match reports do not update personal progress or personal bests.

The backend validates level definitions; it does not implement the client's game engine or Builder.
Ranking scope and score values live here, but public leaderboard projections and competition-rank assignment belong to application.

## Dependency and boundary rules

- Import no outer layer, NestJS, Express, Mongoose or database driver.
- Use business names (`progress`, `score`, `level`), not storage or transport mechanisms (`row`, `request`, `json`, `jwt`).
- Keep domain invariants in domain values. Convert raw HTTP and persisted values at adapter boundaries rather than adding framework annotations here.
- Use `Optional<T>` for values that may be absent in domain contracts.
- Keep registration of concrete strategies in infrastructure; the common validator depends on its strategy interfaces.

## Verification

Domain behavior tests live in [`test/domain`](../../test/domain).
Lint enforces the configured layer restrictions; the separate architecture suite checks allowed and forbidden import examples.
