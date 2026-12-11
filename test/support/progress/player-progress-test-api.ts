import { GameCatalog } from '../../../src/application/game-catalog.js';
import type { ILevelRepository } from '../../../src/application/ports/level-repository.js';
import type {
  IProgressRepository,
  ProgressInput,
} from '../../../src/application/ports/progress-repository.js';
import {
  BestScoreProgressModel,
  LevelProgressModel,
  ProgressInputError,
} from '../../../src/application/progress/progress-model.js';
import type { ProgressView } from '../../../src/application/progress/progress-view.js';
import { GetGameProgressUseCase } from '../../../src/application/use-cases/get-game-progress.use-case.js';
import { ListPlayerProgressUseCase } from '../../../src/application/use-cases/list-player-progress.use-case.js';
import { SyncPlayerProgressUseCase } from '../../../src/application/use-cases/sync-player-progress.use-case.js';
import { GameId } from '../../../src/domain/game/game-id.js';
import type { Level } from '../../../src/domain/level/level.js';
import type { Progress } from '../../../src/domain/progress/progress.js';
import { Count } from '../../../src/domain/shared/count.js';
import { DomainError } from '../../../src/domain/shared/domain-error.js';
import { Optional } from '../../../src/domain/shared/optional.js';
import { UserId } from '../../../src/domain/user/user-id.js';
import { ProgressMother, progressValues } from './progress-mother.js';

class ProgressAnswers implements IProgressRepository {
  records: Progress[] = [];
  retained?: Progress;
  written: ProgressInput[] = [];
  requestedPlayer?: string;

  async find(userId: UserId, gameId: GameId): Promise<Optional<Progress>> {
    this.requestedPlayer = userId.toString();
    const found = this.records.find(
      (record) => record.userId.equals(userId) && record.gameId.equals(gameId),
    );
    return found ? Optional.of(found) : Optional.empty();
  }

  async listForUser(userId: UserId): Promise<readonly Progress[]> {
    this.requestedPlayer = userId.toString();
    return this.records.filter((record) => record.userId.equals(userId));
  }

  async saveBest(snapshot: ProgressInput): Promise<Progress> {
    this.written.push(snapshot);
    if (!this.retained)
      throw new Error('The test must configure a retained answer');
    return this.retained;
  }
}

class AvailableLevels implements Pick<ILevelRepository, 'list'> {
  private readonly records: Level[] = [];

  add(id: string, gameId: string): void {
    this.records.push(ProgressMother.availableLevel(id, gameId));
  }

  async list(gameId: GameId): Promise<readonly Level[]> {
    return this.records.filter((level) => level.gameId.equals(gameId));
  }
}

export class PlayerProgressTestAPI {
  private readonly repository = new ProgressAnswers();
  private readonly levels = new AvailableLevels();
  private readonly catalog = new GameCatalog([
    {
      game: GameId.of('hexa-lines'),
      model: new BestScoreProgressModel(),
      ranking: 'game',
    },
    {
      game: GameId.of('hexa-fit'),
      model: new LevelProgressModel(Count.of(3)),
      ranking: 'level',
    },
    {
      game: GameId.of('hexa-sort'),
      model: new LevelProgressModel(Count.of(0)),
      ranking: 'level',
    },
  ]);
  private attempt = ProgressMother.levelAttempt();
  private requestedGame = 'hexa-fit';
  private result?: ProgressView;
  private listed?: readonly ProgressView[];
  private failure?: { code?: string; field?: string };

  givenNoSavedProgress(game: string): this {
    this.requestedGame = game;
    return this;
  }

  givenRequestedGame(game: string): this {
    this.requestedGame = game;
    return this;
  }

  givenSavedProgressForTwoGames(): this {
    this.repository.records = [
      ProgressMother.saved(ProgressMother.score(120)),
      ProgressMother.saved(ProgressMother.levelAttempt()),
    ];
    return this;
  }

  givenScoreAttempt(): this {
    this.attempt = ProgressMother.score(80);
    this.repository.retained = ProgressMother.saved(ProgressMother.score(120));
    return this;
  }

  givenLevelAttempt(): this {
    this.attempt = ProgressMother.levelAttempt();
    this.levels.add('fit-001', 'hexa-fit');
    this.repository.retained = ProgressMother.saved(
      ProgressMother.firstDevice(),
    );
    return this;
  }

  givenInvalidAttempt(
    reason:
      | 'missing-score'
      | 'score-with-levels'
      | 'levels-with-score'
      | 'sort-with-stars'
      | 'foreign-level'
      | 'unknown-game',
  ): this {
    this.attempt = ProgressMother.levelAttempt();
    this.repository.retained = ProgressMother.saved(
      ProgressMother.levelAttempt(),
    );
    if (reason === 'missing-score') this.attempt.game = 'hexa-lines';
    if (reason === 'score-with-levels') {
      this.attempt.game = 'hexa-lines';
      this.attempt.bestScore = 80;
    }
    if (reason === 'levels-with-score') this.attempt.bestScore = 80;
    if (reason === 'sort-with-stars') {
      this.attempt.game = 'hexa-sort';
      this.attempt.levels[0]!.id = 'sort-001';
      this.attempt.levels[0]!.stars = 1;
      this.levels.add('sort-001', 'hexa-sort');
    }
    if (reason === 'foreign-level') this.levels.add('fit-001', 'hexa-sort');
    if (reason === 'unknown-game') this.attempt.game = 'unregistered-game';
    return this;
  }

  givenSortAttemptWithoutStars(): this {
    this.attempt = ProgressMother.levelAttempt();
    this.attempt.game = 'hexa-sort';
    this.attempt.levels[0]!.id = 'sort-001';
    this.attempt.levels[0]!.stars = 0;
    this.levels.add('sort-001', 'hexa-sort');
    this.repository.retained = ProgressMother.saved(this.attempt);
    return this;
  }

  async whenProgressIsRead(): Promise<this> {
    return this.observe(async () => {
      this.result = await new GetGameProgressUseCase(
        this.repository,
        this.catalog,
      ).execute({
        userId: UserId.of('player-1'),
        gameId: GameId.of(this.requestedGame),
      });
    });
  }

  async whenProgressIsListed(): Promise<this> {
    return this.observe(async () => {
      this.listed = await new ListPlayerProgressUseCase(
        this.repository,
      ).execute(UserId.of('player-1'));
    });
  }

  async whenProgressIsSynced(): Promise<this> {
    return this.observe(async () => {
      this.result = await new SyncPlayerProgressUseCase(
        this.repository,
        this.catalog,
        this.levels,
      ).execute(ProgressMother.input(this.attempt));
    });
  }

  returnedProgress() {
    if (!this.result) throw new Error('No progress returned');
    return progressValues(this.result);
  }
  listedProgress() {
    if (!this.listed) throw new Error('No progress listed');
    return this.listed.map(progressValues);
  }
  submittedProgress() {
    return this.repository.written.map((input) => ({
      player: input.userId.toString(),
      game: input.gameId.toString(),
      bestScore: input.bestScore.isPresent()
        ? input.bestScore.get().toNumber()
        : null,
      levels: input.levels.map((level) => ({
        id: level.levelId.toString(),
        completed: level.completed,
        stars: level.stars.toNumber(),
        score: level.bestScore.toNumber(),
      })),
    }));
  }
  returnedFields() {
    if (!this.result) throw new Error('No progress returned');
    return Object.keys(this.result).sort();
  }
  listedFields() {
    if (!this.listed) throw new Error('No progress listed');
    return this.listed.map((view) => Object.keys(view).sort());
  }
  requestedPlayer() {
    return this.repository.requestedPlayer;
  }
  error() {
    return this.failure;
  }

  private async observe(action: () => Promise<void>): Promise<this> {
    this.failure = undefined;
    try {
      await action();
    } catch (error) {
      if (error instanceof ProgressInputError)
        this.failure = { field: error.field };
      else if (error instanceof DomainError)
        this.failure = { code: error.code };
      else throw error;
    }
    return this;
  }
}
