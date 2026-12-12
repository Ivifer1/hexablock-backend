import type { FriendshipId } from '../friendship/friendship-id.js';
import type { Level } from '../level/level.js';
import { Score } from '../score/score.js';
import { DomainError } from '../shared/domain-error.js';
import { ErrorCode } from '../shared/error-code.js';
import { Optional } from '../shared/optional.js';
import type { UserId } from '../user/user-id.js';
import {
  type BoardSnapshot,
  type MatchId,
  MatchRevision,
  type MatchSeed,
  MatchWindow,
  ScoreSequence,
} from './match-values.js';

export interface MatchChallenge {
  readonly level: Level;
  readonly seed: MatchSeed;
}

export interface ScoreReport {
  readonly sequence: ScoreSequence;
  readonly score: Score;
  readonly finished: boolean;
  readonly board?: Optional<BoardSnapshot>;
}

export interface MatchPlayer extends ScoreReport {
  readonly userId: UserId;
  readonly ready: boolean;
  readonly abandoned: boolean;
  readonly board: Optional<BoardSnapshot>;
}

type Pair = readonly [MatchPlayer, MatchPlayer];
function entrant(userId: UserId): MatchPlayer {
  return {
    userId,
    ready: false,
    sequence: ScoreSequence.of(0),
    score: Score.of(0),
    finished: false,
    abandoned: false,
    board: Optional.empty(),
  };
}

function conflict(): never {
  throw new DomainError(ErrorCode.MatchConflict);
}

export class Match {
  private constructor(
    readonly id: MatchId,
    readonly friendshipId: FriendshipId,
    readonly challenge: MatchChallenge,
    readonly players: Pair,
    readonly revision: MatchRevision,
    readonly window: Optional<MatchWindow>,
    readonly closed: boolean,
  ) {
    const [first, second] = players;
    if (
      first.userId.equals(second.userId) ||
      window.isPresent() !== (first.ready && second.ready) ||
      (first.abandoned && second.abandoned)
    ) {
      throw new DomainError(ErrorCode.InvalidMatch);
    }
  }

  static open(
    id: MatchId,
    friendshipId: FriendshipId,
    creator: UserId,
    guest: UserId,
    challenge: MatchChallenge,
  ) {
    return new Match(
      id,
      friendshipId,
      challenge,
      [entrant(creator), entrant(guest)],
      MatchRevision.of(0),
      Optional.empty(),
      false,
    );
  }

  static restore(
    id: MatchId,
    friendshipId: FriendshipId,
    challenge: MatchChallenge,
    players: Pair,
    revision: MatchRevision,
    window: Optional<MatchWindow>,
    closed: boolean,
  ) {
    return new Match(
      id,
      friendshipId,
      challenge,
      players,
      revision,
      window,
      closed,
    );
  }

  player(actor: UserId): MatchPlayer {
    const player = this.players.find((candidate) =>
      candidate.userId.equals(actor),
    );
    if (!player) throw new DomainError(ErrorCode.MatchNotFound);
    return player;
  }

  private update(
    player: MatchPlayer,
    window: Optional<MatchWindow>,
    closed: boolean,
  ) {
    const [first, second] = this.players;
    const pair: Pair = first.userId.equals(player.userId)
      ? [player, second]
      : [first, player];
    return new Match(
      this.id,
      this.friendshipId,
      this.challenge,
      pair,
      this.revision.next(),
      window,
      closed,
    );
  }

  private expired(now: Date) {
    return this.window.isPresent() && this.window.get().expired(now);
  }

  settle(now: Date) {
    if (this.closed || !this.expired(now)) return this;
    return new Match(
      this.id,
      this.friendshipId,
      this.challenge,
      this.players,
      this.revision.next(),
      this.window,
      true,
    );
  }

  ready(actor: UserId, now: Date) {
    const player = this.player(actor);
    if (player.ready) return this;
    if (this.closed) conflict();
    const window = this.players.some((other) => other.ready)
      ? Optional.of(MatchWindow.schedule(now))
      : this.window;
    return this.update({ ...player, ready: true }, window, false);
  }

  report(actor: UserId, report: ScoreReport, now: Date) {
    const player = this.player(actor);
    if (report.sequence.isInitial()) conflict();
    const nextBoard = report.board ?? Optional.empty();
    const sameBoard =
      nextBoard.isPresent() === player.board.isPresent() &&
      (!nextBoard.isPresent() || nextBoard.get().equals(player.board.get()));
    if (
      report.sequence.equals(player.sequence) &&
      report.finished === player.finished &&
      report.score.toNumber() === player.score.toNumber() &&
      sameBoard
    )
      return this;
    if (
      this.closed ||
      player.finished ||
      !this.window.isPresent() ||
      !this.window.get().hasStarted(now) ||
      this.expired(now) ||
      !report.sequence.follows(player.sequence)
    )
      conflict();
    return this.update(
      {
        ...player,
        score: report.score,
        sequence: report.sequence,
        finished: report.finished,
        board: nextBoard,
      },
      this.window,
      report.finished,
    );
  }

  abandon(actor: UserId, now: Date) {
    const player = this.player(actor);
    if (player.abandoned) return this;
    if (this.closed || this.expired(now)) conflict();
    return this.update({ ...player, abandoned: true }, this.window, true);
  }

  winner(): Optional<UserId> {
    if (!this.closed) return Optional.empty();
    const [first, second] = this.players;
    if (first.abandoned || first.finished) return Optional.of(second.userId);
    if (second.abandoned || second.finished) return Optional.of(first.userId);
    if (first.score.isGreaterThan(second.score))
      return Optional.of(first.userId);
    if (second.score.isGreaterThan(first.score))
      return Optional.of(second.userId);
    return Optional.empty();
  }
}
