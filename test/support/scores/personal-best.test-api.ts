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

  achievementTime(): string {
    if (!this.achievement) throw new Error('Achievement date not prepared');
    return this.achievement.toDate().toISOString();
  }

  errorCode(): string | undefined {
    return this.failure?.code;
  }
}
