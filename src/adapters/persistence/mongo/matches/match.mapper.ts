import { FriendshipId } from '../../../../domain/friendship/friendship-id.js';
import {
  BoardSnapshot,
  MatchId,
  MatchRevision,
  MatchSeed,
  MatchWindow,
  ScoreSequence,
} from '../../../../domain/matches/match-values.js';
import { Match, type MatchPlayer } from '../../../../domain/matches/match.js';
import { Score } from '../../../../domain/score/score.js';
import { Optional } from '../../../../domain/shared/optional.js';
import { UserId } from '../../../../domain/user/user-id.js';
import type { LevelMapper } from '../level.mapper.js';
import type { MatchDocument, PlayerDocument } from './match.schema.js';

function savePlayer(player: MatchPlayer): PlayerDocument {
  return {
    userId: player.userId.toString(),
    ready: player.ready,
    sequence: player.sequence.toNumber(),
    score: player.score.toNumber(),
    finished: player.finished,
    abandoned: player.abandoned,
    board: player.board.isPresent()
      ? {
          cells: player.board.get().toCells().map((cell) => ({
            key: cell.key,
            tokens: [...cell.tokens],
          })),
        }
      : null,
  };
}

function loadPlayer(player: PlayerDocument): MatchPlayer {
  return {
    userId: UserId.of(player.userId),
    ready: player.ready,
    sequence: ScoreSequence.of(player.sequence),
    score: Score.of(player.score),
    finished: player.finished,
    abandoned: player.abandoned,
    board: player.board
      ? Optional.of(BoardSnapshot.of(player.board.cells))
      : Optional.empty(),
  };
}

export class MatchMapper {
  constructor(private readonly levels: LevelMapper) {}
  toDocument(match: Match): MatchDocument {
    const [first, second] = match.players;
    return {
      _id: match.id.toString(),
      friendshipId: match.friendshipId.toString(),
      level: this.levels.toDocument(match.challenge.level),
      seed: match.challenge.seed.toNumber(),
      players: [savePlayer(first), savePlayer(second)],
      startsAt: match.window.isPresent()
        ? new Date(match.window.get().startMilliseconds())
        : null,
      revision: match.revision.toNumber(),
      closed: match.closed,
    };
  }

  toDomain(doc: MatchDocument) {
    const [first, second] = doc.players;
    return Match.restore(
      MatchId.of(doc._id),
      FriendshipId.of(doc.friendshipId),
      { level: this.levels.toDomain(doc.level), seed: MatchSeed.of(doc.seed) },
      [loadPlayer(first), loadPlayer(second)],
      MatchRevision.of(doc.revision),
      doc.startsAt
        ? Optional.of(MatchWindow.fromStart(doc.startsAt))
        : Optional.empty(),
      doc.closed,
    );
  }
}
