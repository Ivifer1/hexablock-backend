import { GameCatalog } from '../../../src/application/game-catalog.js';
import type { ILevelRepository } from '../../../src/application/ports/level-repository.js';
import type {
  IPersonalBestRepository,
  PersonalBestAttempt,
  PersonalBestResult,
} from '../../../src/application/ports/personal-best-repository.js';
import { BestScoreProgressModel } from '../../../src/application/progress/progress-model.js';
import { ScoreInputError } from '../../../src/application/use-cases/score-input.error.js';
import {
  SubmitScoreUseCase,
  type SubmitScoreInput,
} from '../../../src/application/use-cases/submit-score.use-case.js';
import { GameId } from '../../../src/domain/game/game-id.js';
import type { Level } from '../../../src/domain/level/level.js';
import { LevelId } from '../../../src/domain/level/level-id.js';
import { DomainError } from '../../../src/domain/shared/domain-error.js';
import { Optional } from '../../../src/domain/shared/optional.js';
import {
  scoreRecordView,
  type ScoreRecordView,
} from './personal-best.test-api.js';
import { ScoreMother } from './score.mother.js';

class PreparedScoreRecords implements IPersonalBestRepository {
  readonly attempts: PersonalBestAttempt[] = [];
  answer: PersonalBestResult = {
    record: ScoreMother.gameRecord(170),
    personalBest: false,
  };

  async retain(attempt: PersonalBestAttempt): Promise<PersonalBestResult> {
    this.attempts.push(attempt);
    return this.answer;
  }
}

class PreparedLevels implements Pick<ILevelRepository, 'findById'> {
  available: Level | undefined = ScoreMother.level();

  async findById(id: LevelId): Promise<Optional<Level>> {
    return this.available?.id.equals(id)
      ? Optional.of(this.available)
      : Optional.empty();
  }
}

export class SubmitScoreTestAPI {
  private input: SubmitScoreInput = ScoreMother.gameAttempt();
  private readonly levels = new PreparedLevels();
  private readonly records = new PreparedScoreRecords();
  private result: PersonalBestResult | undefined;
  private failure: DomainError | ScoreInputError | undefined;
  private readonly useCase = new SubmitScoreUseCase(
    new GameCatalog([
      {
        game: GameId.of('score-game'),
        model: new BestScoreProgressModel(),
        ranking: 'game',
      },
      {
        game: GameId.of('level-game'),
        model: new BestScoreProgressModel(),
        ranking: 'level',
      },
    ]),
    this.levels,
    this.records,
  );

  givenLevelAttempt(): this {
    this.input = ScoreMother.levelAttempt();
    this.records.answer = {
      record: ScoreMother.levelRecord(170),
      personalBest: false,
    };
    return this;
  }

  givenGameAttemptWithLevel(): this {
    this.input = {
      ...this.input,
      levelId: Optional.of(LevelId.of('demo-001')),
    };
    return this;
  }

  givenLevelAttemptWithoutLevel(): this {
    this.givenLevelAttempt();
    this.input = { ...this.input, levelId: Optional.empty() };
    return this;
  }

  givenMissingLevel(): this {
    this.givenLevelAttempt();
    this.levels.available = undefined;
    return this;
  }

  givenLevelFromAnotherGame(): this {
    this.givenLevelAttempt();
    this.levels.available = ScoreMother.level('another-game');
    return this;
  }

  givenUnknownGame(): this {
    this.input = { ...this.input, gameId: GameId.of('unknown-game') };
    return this;
  }

  givenNewPersonalBestResult(): this {
    this.records.answer = {
      record: ScoreMother.record(this.input, 130, ScoreMother.laterTime()),
      personalBest: true,
    };
    return this;
  }

  async whenScoreIsSubmitted(): Promise<this> {
    try {
      this.result = await this.useCase.execute(this.input);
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

  submittedAttempts() {
    return this.records.attempts.map((attempt) => ({
      playerId: attempt.playerId.toString(),
      gameId: attempt.scope.gameId.toString(),
      levelId: attempt.scope.levelId.isPresent()
        ? attempt.scope.levelId.get().toString()
        : null,
      score: attempt.score.toNumber(),
    }));
  }

  retainedResult(): { record: ScoreRecordView; personalBest: boolean } {
    if (!this.result) throw new Error('No submitted result is available');
    return {
      record: scoreRecordView(this.result.record),
      personalBest: this.result.personalBest,
    };
  }

  rejection(): { code?: string; field?: string } | undefined {
    if (this.failure instanceof DomainError) return { code: this.failure.code };
    if (this.failure instanceof ScoreInputError)
      return { field: this.failure.field };
    return undefined;
  }
}
