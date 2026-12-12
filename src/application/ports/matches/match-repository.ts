import type { Match } from '../../../domain/matches/match.js';
import type {
  MatchId,
  MatchRevision,
  MatchSeed,
} from '../../../domain/matches/match-values.js';
import type { Optional } from '../../../domain/shared/optional.js';
import type { UserId } from '../../../domain/user/user-id.js';

export interface IMatchRepository {
  findFor(id: MatchId, actor: UserId): Promise<Optional<Match>>;
  listOpen(actor: UserId): Promise<readonly Match[]>;
  /** False means the ID was already claimed. Never replace on create. */
  create(match: Match): Promise<boolean>;
  /** A stale revision leaves the entire match unchanged. */
  replace(match: Match, expected: MatchRevision): Promise<boolean>;
}

export interface IMatchSeedSource {
  next(): MatchSeed;
}
