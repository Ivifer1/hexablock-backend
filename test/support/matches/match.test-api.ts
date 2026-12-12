import { expect } from 'vitest';
import { UserId } from '../../../src/domain/user/user-id.js';
import { Score } from '../../../src/domain/score/score.js';
import { ScoreSequence } from '../../../src/domain/matches/match-values.js';
import { ErrorCode } from '../../../src/domain/shared/error-code.js';
import { DomainError } from '../../../src/domain/shared/domain-error.js';
import { MatchMother } from './match.mother.js';

type Player = 'ana' | 'luis';
export class MatchTestAPI {
  private match = MatchMother.waiting();
  private time = MatchMother.instant();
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

  givenReport(name: Player, sequence: number, score: number, finished = false) {
    this.match = this.match.report(
      UserId.of(name),
      {
        sequence: ScoreSequence.of(sequence),
        score: Score.of(score),
        finished,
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
  ) {
    try {
      this.givenReport(name, sequence, score, finished);
    } catch (error) {
      this.error = error;
    }
    return this;
  }

  whenSettled() {
    this.match = this.match.settle(this.time);
    return this;
  }

  whenAbandoning(name: Player) {
    this.match = this.match.abandon(UserId.of(name), this.time);
    return this;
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

  thenPlaying() {
    expect(this.match.closed).toBe(false);
    expect(this.match.winner().isPresent()).toBe(false);
  }

  thenWinner(name: Player) {
    expect(this.match.closed).toBe(true);
    expect(this.match.winner().get().toString()).toBe(name);
  }

  thenDraw() {
    expect(this.match.closed).toBe(true);
    expect(this.match.winner().isPresent()).toBe(false);
  }
}
