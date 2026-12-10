import { expect } from 'vitest';
import { AchievedAt } from '../../../src/domain/score/achieved-at.js';
import { PersonalBest } from '../../../src/domain/score/personal-best.js';
import { Score } from '../../../src/domain/score/score.js';
import { DomainError } from '../../../src/domain/shared/domain-error.js';
import { ScoreMother } from './score.mother.js';

export interface ScoreRecordView {
  playerId: string;
  gameId: string;
  levelId: string | null;
  score: number;
  achievedAt: string;
}

export function scoreRecordView(record: PersonalBest): ScoreRecordView {
  return {
    playerId: record.playerId.toString(),
    gameId: record.scope.gameId.toString(),
    levelId: record.scope.levelId.isPresent()
      ? record.scope.levelId.get().toString()
      : null,
    score: record.score.toNumber(),
    achievedAt: record.achievedAt.toDate().toISOString(),
  };
}

// Exercises the public model only; real endpoint retention is tested separately.
export class PersonalBestTestAPI {
  private original = ScoreMother.gameRecord();
  private retained: PersonalBest | undefined;
  private failure: DomainError | undefined;
  private achievement: AchievedAt | undefined;
  private inputDate: Date | undefined;

  private newResultScenario: { score: number; time: string } | undefined;
  private hasPersonalBest = true;
  private personalBestScenario: { score: number; time: string } | undefined;

  givenNoPersonalBest(): this {
    this.hasPersonalBest = false;
    return this;
  }

  givenPersonalBest(score: number, time: string): this {
    this.hasPersonalBest = true;
    this.personalBestScenario = { score, time };
    return this;
  }

  givenNewResult(score: number, time: string): this {
    this.newResultScenario = { score, time };
    return this;
  }

  whenResultIsRecorded(): this {
    if (!this.newResultScenario) throw new Error('New result not prepared');
    const { score, time } = this.newResultScenario;
    if (this.hasPersonalBest) {
      if (this.personalBestScenario) {
        this.original = ScoreMother.record(
          ScoreMother.levelAttempt(),
          this.personalBestScenario.score,
          this.personalBestScenario.time,
        );
      }
      const result = ScoreMother.achievedResult(score, time);
      this.retained = this.original.consider(result.score, result.achievedAt);
    } else {
      this.retained = ScoreMother.record(
        ScoreMother.gameAttempt(),
        score,
        time,
      );
    }
    return this;
  }

  thenPersonalBestShouldBe(score: number, achievedAt: string): this {
    const retained = this.retainedRecord();
    expect(retained.score).toBe(score);
    expect(retained.achievedAt).toBe(achievedAt);
    const original = this.originalRecord();
    expect(retained.playerId).toBe(original.playerId);
    expect(retained.gameId).toBe(original.gameId);
    expect(retained.levelId).toBe(original.levelId);
    if (this.personalBestScenario) {
      expect(original.score).toBe(this.personalBestScenario.score);
      expect(original.achievedAt).toBe(this.personalBestScenario.time);
    }
    return this;
  }

  givenLevelRecord(): this {
    this.original = ScoreMother.levelRecord();
    return this;
  }

  givenAchievementDate(): this {
    this.inputDate = new Date(ScoreMother.firstTime());
    this.achievement = AchievedAt.of(this.inputDate);
    return this;
  }

  whenFirstZeroScoreIsRecorded(): this {
    this.retained = ScoreMother.gameRecord(0);
    return this;
  }

  whenAttemptIsConsidered(score: number): this {
    this.retained = this.original.consider(
      Score.of(score),
      AchievedAt.of(new Date(ScoreMother.laterTime())),
    );
    return this;
  }

  whenExternalDatesAreChanged(): this {
    if (!this.inputDate || !this.achievement)
      throw new Error('Achievement date not prepared');
    this.inputDate.setTime(0);
    this.achievement.toDate().setTime(1);
    return this;
  }

  whenScoreIsCreated(value: number): this {
    try {
      Score.of(value);
    } catch (error) {
      if (!(error instanceof DomainError)) throw error;
      this.failure = error;
    }
    return this;
  }

  retainedRecord(): ScoreRecordView {
    if (!this.retained) throw new Error('No score operation was executed');
    return scoreRecordView(this.retained);
  }

  originalRecord(): ScoreRecordView {
    return scoreRecordView(this.original);
  }

  thenAchievementTimeShouldBe(expected: string): this {
    expect(this.achievementTime()).toBe(expected);
    return this;
  }

  thenScoreShouldBeRejected(): this {
    expect(this.errorCode()).toBe('INVALID_SCORE');
    return this;
  }

  achievementTime(): string {
    if (!this.achievement) throw new Error('Achievement date not prepared');
    return this.achievement.toDate().toISOString();
  }

  errorCode(): string | undefined {
    return this.failure?.code;
  }
}
