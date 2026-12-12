import { expect } from 'vitest';
import { GameCatalog } from '../../../src/application/game-catalog.js';
import type { ILevelRepository } from '../../../src/application/ports/level-repository.js';
import type {
  IPersonalBestRepository,
  PersonalBestAttempt,
  PersonalBestResult,
} from '../../../src/application/ports/personal-best-repository.js';
import {
  BestScoreProgressModel,
  LevelProgressModel,
} from '../../../src/application/progress/progress-model.js';
import { ScoreInputError } from '../../../src/application/use-cases/score-input.error.js';
import { SubmitScoreUseCase } from '../../../src/application/use-cases/submit-score.use-case.js';
import { GameId } from '../../../src/domain/game/game-id.js';
import type { Level } from '../../../src/domain/level/level.js';
import type { LevelId } from '../../../src/domain/level/level-id.js';
import { Count } from '../../../src/domain/shared/count.js';
import { DomainError } from '../../../src/domain/shared/domain-error.js';
import { Optional } from '../../../src/domain/shared/optional.js';
import { scoreRecordView } from './personal-best.test-api.js';
import { ScoreMother } from './score.mother.js';

class PreparedScoreRecords implements IPersonalBestRepository {
  readonly attempts: PersonalBestAttempt[] = [];
  answer?: PersonalBestResult;
  async retain(attempt: PersonalBestAttempt): Promise<PersonalBestResult> {
    this.attempts.push(attempt);
    if (!this.answer) throw new Error('Confirmed record not prepared');
    return this.answer;
  }
}
class PreparedLevels implements Pick<ILevelRepository, 'findById'> {
  available?: Level;
  async findById(id: LevelId): Promise<Optional<Level>> {
    return this.available?.id.equals(id)
      ? Optional.of(this.available)
      : Optional.empty();
  }
}
export class SubmitScoreTestAPI {
  private score = 130;
  private game = 'score-game';
  private includesLevel = false;
  private levelExists = true;
  private levelGame = 'level-game';
  private confirmed?: { score: number; time: string; personalBest: boolean };
  private readonly levels = new PreparedLevels();
  private readonly records = new PreparedScoreRecords();
  private result?: PersonalBestResult;
  private failure?: DomainError | ScoreInputError;

  givenGameResult(score: number): this {
    this.score = score;
    this.game = 'score-game';
    this.includesLevel = false;
    return this;
  }
  givenLevelResult(score: number): this {
    this.score = score;
    this.game = 'level-game';
    this.includesLevel = true;
    return this;
  }
  givenConfirmedPreviousRecord(score: number, time: string): this {
    this.confirmed = { score, time, personalBest: false };
    return this;
  }
  givenConfirmedNewRecord(score: number, time: string): this {
    this.confirmed = { score, time, personalBest: true };
    return this;
  }
  givenALevelIsSuppliedForTheGlobalGame(): this {
    this.includesLevel = true;
    return this;
  }
  givenTheLevelIsNotSupplied(): this {
    this.includesLevel = false;
    return this;
  }
  givenTheLevelDoesNotExist(): this {
    this.levelExists = false;
    return this;
  }
  givenTheLevelBelongsToAnotherGame(): this {
    this.levelGame = 'another-game';
    return this;
  }
  givenTheGameIsUnregistered(): this {
    this.game = 'unknown-game';
    return this;
  }

  async whenScoreIsSubmitted(): Promise<this> {
    const input = ScoreMother.submission(
      this.score,
      this.game,
      this.includesLevel ? 'demo-001' : undefined,
    );
    this.levels.available = this.levelExists
      ? ScoreMother.level(this.levelGame)
      : undefined;
    if (this.confirmed)
      this.records.answer = {
        record: ScoreMother.record(
          input,
          this.confirmed.score,
          this.confirmed.time,
        ),
        personalBest: this.confirmed.personalBest,
      };
    const catalog = new GameCatalog([
      {
        game: GameId.of('score-game'),
        model: new BestScoreProgressModel(),
        ranking: 'game',
      },
      {
        game: GameId.of('level-game'),
        model: new LevelProgressModel(Count.of(3)),
        ranking: 'level',
      },
    ]);
    try {
      this.result = await new SubmitScoreUseCase(
        catalog,
        this.levels,
        this.records,
      ).execute(input);
    } catch (error) {
      if (
        !(error instanceof DomainError) &&
        !(error instanceof ScoreInputError)
      )
        throw error;
      this.failure = error;
    }
    return this;
  }
  thenScoreShouldBeSubmitted(score: number): this {
    expect(this.failure).toBeUndefined();
    expect(
      this.records.attempts.map((attempt) => ({
        player: attempt.playerId.toString(),
        game: attempt.scope.gameId.toString(),
        level: attempt.scope.levelId.isPresent()
          ? attempt.scope.levelId.get().toString()
          : null,
        score: attempt.score.toNumber(),
      })),
    ).toEqual([
      {
        player: 'player-1',
        game: this.game,
        level: this.includesLevel ? 'demo-001' : null,
        score,
      },
    ]);
    return this;
  }
  thenPreviousRecordShouldBe(score: number, time: string): this {
    return this.assertRecord(score, time, false);
  }
  thenNewRecordShouldBe(score: number, time: string): this {
    return this.assertRecord(score, time, true);
  }
  thenInvalidLevelScopeShouldBeRejected(): this {
    expect(this.failure).toBeInstanceOf(ScoreInputError);
    expect((this.failure as ScoreInputError).field).toBe('levelId');
    return this;
  }
  thenUnknownGameShouldBeRejected(): this {
    expect(this.failure).toBeInstanceOf(DomainError);
    expect((this.failure as DomainError).code).toBe('GAME_NOT_FOUND');
    return this;
  }
  thenNoScoreShouldBeRecorded(): this {
    expect(this.records.attempts).toEqual([]);
    expect(this.result).toBeUndefined();
    return this;
  }
  private assertRecord(
    score: number,
    time: string,
    personalBest: boolean,
  ): this {
    expect(this.failure).toBeUndefined();
    if (!this.result) throw new Error('No submitted result is available');
    expect({
      record: scoreRecordView(this.result.record),
      personalBest: this.result.personalBest,
    }).toEqual({
      record: {
        playerId: 'player-1',
        gameId: this.game,
        levelId: this.includesLevel ? 'demo-001' : null,
        score,
        achievedAt: time,
      },
      personalBest,
    });
    return this;
  }
}
