import { expect } from 'vitest';
import { UserId } from '../../../src/domain/user/user-id.js';
import { Score } from '../../../src/domain/score/score.js';
import {
  BoardSnapshot,
  type BoardSnapshotCell,
  ScoreSequence,
} from '../../../src/domain/matches/match-values.js';
import { Optional } from '../../../src/domain/shared/optional.js';
import { ErrorCode } from '../../../src/domain/shared/error-code.js';
import { DomainError } from '../../../src/domain/shared/domain-error.js';
import { MatchMother } from './match.mother.js';

type Player = 'ana' | 'luis';
export class MatchTestAPI {
  private match = MatchMother.waiting();
  private time = MatchMother.instant();
  private finalScore!: { player: Player; total: number };
  private anaSubmittedScore!: number;
  private error: unknown;

  givenBothReady() {
    this.match = this.match
      .ready(UserId.of('ana'), this.time)
      .ready(UserId.of('luis'), this.time);
    return this.givenTime(3000);
  }

  givenTime(milliseconds: number) {
    this.time = MatchMother.instant(milliseconds);
    return this;
  }

  givenDeadline() {
    return this.givenTime(183000);
  }

  givenLastMillisecond() {
    return this.givenTime(182999);
  }

  givenMatchIsAboutToEnd() {
    return this.givenLastMillisecond();
  }

  givenMatchIsUnderway() {
    return this.givenTime(4000);
  }

  givenCountdownIsStillRunning() {
    return this.givenTime(2999);
  }

  givenTheMatchTimeHasExpired() {
    return this.givenDeadline();
  }

  givenScores(ana: number, luis: number) {
    return this.givenReport('ana', 1, ana).givenReport('luis', 1, luis);
  }

  givenAnaHasAcceptedScore(score: number) {
    return this.givenReport('ana', 1, score).givenReport('ana', 2, score);
  }

  givenLuisHasAcceptedScore(score: number) {
    return this.givenReport('luis', 1, score).givenReport('luis', 2, score);
  }

  givenAnaHasNoMovesWithScore(score: number) {
    return this.givenReport('ana', 1, score).givenReport('ana', 2, score, true);
  }

  givenAnaWillSubmitScore(score: number) {
    this.anaSubmittedScore = score;
    return this;
  }

  givenNoMovesLeft(player: Player, total: number) {
    this.finalScore = { player, total };
    return this;
  }

  whenReportingFinalScore() {
    const { player, total } = this.finalScore;
    const previous = this.match.player(UserId.of(player)).sequence.toNumber();
    return this.whenReporting(player, previous + 1, total, true);
  }

  givenReport(
    name: Player,
    sequence: number,
    score: number,
    finished = false,
    board?: readonly BoardSnapshotCell[],
  ) {
    this.match = this.match.report(
      UserId.of(name),
      {
        sequence: ScoreSequence.of(sequence),
        score: Score.of(score),
        finished,
        board: board ? Optional.of(BoardSnapshot.of(board)) : Optional.empty(),
      },
      this.time,
    );
    return this;
  }

  whenReporting(
    name: Player,
    sequence: number,
    score: number,
    finished = false,
    board?: readonly BoardSnapshotCell[],
  ) {
    try {
      this.givenReport(name, sequence, score, finished, board);
    } catch (error) {
      this.error = error;
    }
    return this;
  }

  thenBoardSnapshot(name: Player, expected: readonly BoardSnapshotCell[]) {
    expect(this.error).toBeUndefined();
    const board = this.match.player(UserId.of(name)).board;
    expect(board.isPresent()).toBe(true);
    expect(board.get().toCells()).toEqual(BoardSnapshot.of(expected).toCells());
    return this;
  }

  whenAnaReportsAnOlderResult() {
    return this.whenReporting('ana', 1, this.anaSubmittedScore);
  }

  whenAnaReusesTheSameResult() {
    return this.whenReporting('ana', 2, this.anaSubmittedScore);
  }

  whenAnaSubmitsScore() {
    const previous = this.match.player(UserId.of('ana')).sequence.toNumber();
    return this.whenReporting('ana', previous + 1, this.anaSubmittedScore);
  }

  whenAnaSubmitsScoreAfterUndo() {
    return this.whenAnaSubmitsScore();
  }

  whenSettled() {
    this.match = this.match.settle(this.time);
    return this;
  }

  whenTimeRunsOut() {
    return this.whenSettled();
  }

  whenAbandoning(name: Player) {
    this.match = this.match.abandon(UserId.of(name), this.time);
    return this;
  }

  whenAnaAbandonsTheMatch() {
    return this.whenAbandoning('ana');
  }

  thenScores(first: number, second: number) {
    expect(this.error).toBeUndefined();
    expect(this.match.players.map((p) => p.score.toNumber())).toEqual([
      first,
      second,
    ]);
    return this;
  }

  thenConflictWithTotal(score: number) {
    expect(this.error).toBeInstanceOf(DomainError);
    expect(this.error).toMatchObject({ code: ErrorCode.MatchConflict });
    expect(this.match.players[0].score.toNumber()).toBe(score);
  }

  thenAnaKeepsAcceptedScore(score: number) {
    this.thenConflictWithTotal(score);
    return this;
  }

  thenPlaying() {
    expect(this.match.closed).toBe(false);
    expect(this.match.winner().isPresent()).toBe(false);
  }

  thenWinner(name: Player) {
    expect(this.match.closed).toBe(true);
    expect(this.match.winner().get().toString()).toBe(name);
    return this;
  }

  thenNeitherPlayerCanChangeTheResult() {
    const before = this.result();
    for (const name of ['ana', 'luis'] as const) {
      const next = this.match.player(UserId.of(name)).sequence.toNumber() + 1;
      expect(() => this.givenReport(name, next, 900, true)).toThrow(
        expect.objectContaining({ code: ErrorCode.MatchConflict }),
      );
      expect(this.result()).toEqual(before);
    }
  }

  private result() {
    return {
      closed: this.match.closed,
      winner: this.match.winner().get().toString(),
      revision: this.match.revision.toNumber(),
      players: this.match.players.map((p) => ({
        score: p.score.toNumber(),
        sequence: p.sequence.toNumber(),
        finished: p.finished,
        abandoned: p.abandoned,
      })),
    };
  }

  thenDraw() {
    expect(this.match.closed).toBe(true);
    expect(this.match.winner().isPresent()).toBe(false);
  }
}
