import { expect } from 'vitest';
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
import {
  ProgressMother,
  progressValues,
  type ProgressExample,
  type LevelProgressExample,
} from './progress.mother.js';

type LevelAchievement = Omit<LevelProgressExample, 'id'>;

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

  private readScenario?: ProgressExample[];
  private storedBeforeRead?: {
    player: string;
    progress: ReturnType<typeof progressValues>;
  }[];

  givenNoProgressForScoreGame(): this {
    return this.givenNoSavedProgress('hexa-lines');
  }

  givenNoProgressForFit(): this {
    return this.givenNoSavedProgress('hexa-fit');
  }

  givenNoProgressForSort(): this {
    return this.givenNoSavedProgress('hexa-sort');
  }

  givenSavedScoreProgress(score: number, time: string): this {
    this.readScenario ??= [];
    this.readScenario.push(ProgressMother.savedScoreExample(score, time));
    return this;
  }

  givenSavedFitProgress(example: {
    completed: boolean;
    stars: number;
    score: number;
    time: string;
  }): this {
    this.readScenario ??= [];
    this.readScenario.push(ProgressMother.savedFitExample(example));
    return this;
  }

  givenPlayerRequestsScoreGameProgress(): this {
    return this.givenRequestedGame('hexa-lines');
  }

  givenPlayerRequestsFitProgress(): this {
    return this.givenRequestedGame('hexa-fit');
  }

  thenScoreProgressShouldStartAt(score: number): this {
    expect(this.returnedProgress()).toEqual({
      gameId: this.requestedGame,
      bestScore: score,
      levels: [],
      updatedAt: null,
    });
    return this;
  }

  thenNoLevelProgressShouldBeReturned(): this {
    expect(this.returnedProgress()).toEqual({
      gameId: this.requestedGame,
      bestScore: null,
      levels: [],
      updatedAt: null,
    });
    return this;
  }

  thenSavedScoreShouldBe(score: number, time: string): this {
    this.assertScoreProgress(this.result, score, time);
    return this;
  }

  thenSavedFitProgressShouldBe(example: {
    completed: boolean;
    stars: number;
    score: number;
    time: string;
  }): this {
    this.assertFitProgress(this.result, example);
    return this;
  }

  thenListedScoreShouldBe(score: number, time: string): this {
    this.assertScoreProgress(
      this.listed?.find(
        (progress) => progress.gameId.toString() === 'hexa-lines',
      ),
      score,
      time,
    );
    return this;
  }

  thenListedFitProgressShouldBe(example: {
    completed: boolean;
    stars: number;
    score: number;
    time: string;
  }): this {
    this.assertFitProgress(
      this.listed?.find(
        (progress) => progress.gameId.toString() === 'hexa-fit',
      ),
      example,
    );
    return this;
  }

  thenListedGameCountShouldBe(count: number): this {
    expect(this.listed).toHaveLength(count);
    return this;
  }

  thenReadingShouldNotChangeProgress(): this {
    if (!this.storedBeforeRead) throw new Error('No read was executed');
    expect(this.failure).toBeUndefined();
    expect(this.repository.requestedPlayer).toBe('player-1');
    expect(this.repository.written).toEqual([]);
    expect(this.storedProgress()).toEqual(this.storedBeforeRead);
    return this;
  }

  thenReturnedProgressShouldMatchViewContract(): this {
    expect(this.returnedFields()).toEqual([
      'bestScore',
      'gameId',
      'levels',
      'updatedAt',
    ]);
    return this;
  }

  thenListedProgressShouldMatchViewContract(): this {
    expect(this.listedFields()).toEqual([
      ['bestScore', 'gameId', 'levels', 'updatedAt'],
      ['bestScore', 'gameId', 'levels', 'updatedAt'],
    ]);
    return this;
  }

  private assertScoreProgress(
    progress: ProgressView | undefined,
    score: number,
    time: string,
  ): void {
    if (!progress) throw new Error('Expected score progress was not returned');
    expect(progressValues(progress)).toEqual({
      gameId: 'hexa-lines',
      bestScore: score,
      levels: [],
      updatedAt: time,
    });
  }

  private assertFitProgress(
    progress: ProgressView | undefined,
    example: { completed: boolean; stars: number; score: number; time: string },
  ): void {
    if (!progress) throw new Error('Expected Fit progress was not returned');
    expect(progressValues(progress)).toEqual({
      gameId: 'hexa-fit',
      bestScore: null,
      levels: [
        ProgressMother.sharedLevel(
          example.completed,
          example.stars,
          example.score,
        ),
      ],
      updatedAt: example.time,
    });
  }

  private storedProgress() {
    return this.repository.records.map((progress) => ({
      player: progress.userId.toString(),
      progress: progressValues(progress),
    }));
  }

  private prepareRead(): void {
    if (this.readScenario !== undefined)
      this.repository.records = this.readScenario.map((example) =>
        ProgressMother.saved(example),
      );
    this.storedBeforeRead = this.storedProgress();
  }

  givenNoSavedProgress(game: string): this {
    this.readScenario = [];
    this.requestedGame = game;
    return this;
  }

  givenRequestedGame(game: string): this {
    this.requestedGame = game;
    return this;
  }

  givenSavedProgressForTwoGames(): this {
    this.readScenario = [];
    return this.givenSavedScoreProgress(
      120,
      '2026-11-25T00:00:00.000Z',
    ).givenSavedFitProgress({
      completed: true,
      stars: 2,
      score: 90,
      time: '2026-11-25T00:00:00.000Z',
    });
  }

  private confirmedSyncProgress?: ProgressExample;
  private additionalConfirmedFitLevel?: LevelAchievement;
  private availableSyncLevels: { id: string; game: string }[] = [];

  givenScoreToSynchronize(score: number): this {
    this.attempt = ProgressMother.score(score);
    return this;
  }

  givenFitProgressToSynchronize(example: LevelAchievement): this {
    this.attempt = ProgressMother.fitProgressAttempt(example);
    return this;
  }

  givenSortProgressToSynchronize(example: LevelAchievement): this {
    this.attempt = ProgressMother.sortProgressAttempt(example);
    return this;
  }

  givenConfirmedScoreProgress(score: number, time: string): this {
    this.confirmedSyncProgress = ProgressMother.savedScoreExample(score, time);
    return this;
  }

  givenConfirmedFitProgress(
    example: LevelAchievement & { time: string },
  ): this {
    this.confirmedSyncProgress = ProgressMother.savedFitExample(example);
    return this;
  }

  givenAnotherConfirmedFitLevel(example: LevelAchievement): this {
    this.additionalConfirmedFitLevel = { ...example };
    return this;
  }

  givenConfirmedSortProgress(
    example: LevelAchievement & { time: string },
  ): this {
    this.confirmedSyncProgress = {
      ...ProgressMother.sortProgressAttempt(example),
      updatedAt: example.time,
    };
    return this;
  }

  givenFitLevelExists(): this {
    this.availableSyncLevels.push({ id: 'fit-001', game: 'hexa-fit' });
    return this;
  }

  givenSortLevelExists(): this {
    this.availableSyncLevels.push({ id: 'sort-001', game: 'hexa-sort' });
    return this;
  }

  givenAttemptedLevelDoesNotExist(): this {
    this.availableSyncLevels = [];
    return this;
  }

  givenAttemptedLevelBelongsToAnotherGame(): this {
    this.availableSyncLevels = [{ id: 'fit-001', game: 'hexa-sort' }];
    return this;
  }

  givenScoreGameHasNoScoreToSynchronize(): this {
    this.attempt = { ...ProgressMother.emptyLevels(), game: 'hexa-lines' };
    return this;
  }

  givenLevelsAreSubmittedToScoreGame(): this {
    this.attempt = {
      ...ProgressMother.levelAttempt(),
      game: 'hexa-lines',
      bestScore: 80,
    };
    return this;
  }

  givenGlobalScoreIsSubmittedToLevelGame(): this {
    this.attempt = { ...ProgressMother.levelAttempt(), bestScore: 80 };
    return this;
  }

  givenUnregisteredGameProgressToSynchronize(): this {
    this.attempt = {
      ...ProgressMother.levelAttempt(),
      game: 'unregistered-game',
    };
    return this;
  }

  givenUnregisteredGameIsRequested(): this {
    return this.givenNoSavedProgress('unregistered-game');
  }

  thenSynchronizationShouldSucceed(): this {
    expect(this.failure).toBeUndefined();
    expect(this.result).toBeDefined();
    return this;
  }

  thenScoreAttemptShouldBeSubmitted(score: number): this {
    expect(this.submittedProgress()).toEqual([
      { player: 'player-1', game: 'hexa-lines', bestScore: score, levels: [] },
    ]);
    return this;
  }

  thenFitAttemptShouldBeSubmitted(example: LevelAchievement): this {
    expect(this.submittedProgress()).toEqual([
      {
        player: 'player-1',
        game: 'hexa-fit',
        bestScore: null,
        levels: [
          ProgressMother.sharedLevel(
            example.completed,
            example.stars,
            example.score,
          ),
        ],
      },
    ]);
    return this;
  }

  thenSortAttemptShouldBeSubmitted(example: LevelAchievement): this {
    expect(this.submittedProgress()).toEqual([
      {
        player: 'player-1',
        game: 'hexa-sort',
        bestScore: null,
        levels: [{ id: 'sort-001', ...example }],
      },
    ]);
    return this;
  }

  thenConfirmedFitLevelShouldBe(
    example: LevelAchievement & { time: string },
  ): this {
    const progress = this.returnedProgress();
    expect(progress.gameId).toBe('hexa-fit');
    expect(progress.bestScore).toBeNull();
    expect(progress.updatedAt).toBe(example.time);
    expect(progress.levels).toContainEqual(
      ProgressMother.sharedLevel(
        example.completed,
        example.stars,
        example.score,
      ),
    );
    return this;
  }

  thenAnotherConfirmedFitLevelShouldBe(example: LevelAchievement): this {
    expect(this.returnedProgress().levels).toContainEqual(
      ProgressMother.firstDeviceOnlyLevel(
        example.completed,
        example.stars,
        example.score,
      ),
    );
    return this;
  }

  thenConfirmedLevelCountShouldBe(count: number): this {
    expect(this.returnedProgress().levels).toHaveLength(count);
    return this;
  }

  thenConfirmedSortProgressShouldBe(
    example: LevelAchievement & { time: string },
  ): this {
    expect(this.returnedProgress()).toEqual({
      gameId: 'hexa-sort',
      bestScore: null,
      updatedAt: example.time,
      levels: [
        {
          id: 'sort-001',
          completed: example.completed,
          stars: example.stars,
          score: example.score,
        },
      ],
    });
    return this;
  }

  thenMissingScoreShouldBeRejected(): this {
    return this.assertSyncRejection({ field: 'bestScore' });
  }

  thenLevelsShouldBeRejectedForScoreGame(): this {
    return this.assertSyncRejection({ field: 'levels' });
  }

  thenGlobalScoreShouldBeRejectedForLevelGame(): this {
    return this.assertSyncRejection({ field: 'bestScore' });
  }

  thenStarsShouldBeRejected(): this {
    return this.assertSyncRejection({ field: 'levels.stars' });
  }

  thenUnrecognizedLevelShouldBeRejected(): this {
    return this.assertSyncRejection({ field: 'levels' });
  }

  thenUnknownGameShouldBeRejected(): this {
    return this.assertSyncRejection({ code: 'PROGRESS_GAME_NOT_FOUND' });
  }

  thenNothingShouldBeSaved(): this {
    expect(this.repository.written).toEqual([]);
    expect(this.result).toBeUndefined();
    return this;
  }

  private assertSyncRejection(expected: {
    field?: string;
    code?: string;
  }): this {
    expect(this.failure).toEqual(expected);
    return this;
  }

  async whenProgressIsRead(): Promise<this> {
    this.prepareRead();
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
    this.prepareRead();
    return this.observe(async () => {
      this.listed = await new ListPlayerProgressUseCase(
        this.repository,
      ).execute(UserId.of('player-1'));
    });
  }

  async whenProgressIsSynced(): Promise<this> {
    this.result = undefined;
    return this.observe(async () => {
      for (const level of this.availableSyncLevels)
        this.levels.add(level.id, level.game);
      if (this.confirmedSyncProgress) {
        const confirmed = structuredClone(this.confirmedSyncProgress);
        if (this.additionalConfirmedFitLevel) {
          const level = this.additionalConfirmedFitLevel;
          confirmed.levels.push(
            ProgressMother.firstDeviceOnlyLevel(
              level.completed,
              level.stars,
              level.score,
            ),
          );
        }
        this.repository.retained = ProgressMother.saved(confirmed);
      }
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
