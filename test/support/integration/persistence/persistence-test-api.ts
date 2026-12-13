import { randomUUID } from 'node:crypto';
import { MongoClient, type Db } from 'mongodb';
import { createConnection, type Connection, type Model } from 'mongoose';
import { inject } from 'vitest';
import {
  PERSONAL_BEST_COLLECTION,
  PERSONAL_BEST_KEY,
  type PersonalBestDocument,
} from '../../../../src/adapters/persistence/mongo/personal-best.schema.js';
import {
  PROGRESS_COLLATION,
  PROGRESS_COLLECTION,
  PROGRESS_KEY,
  type ProgressDocument,
} from '../../../../src/adapters/persistence/mongo/progress.schema.js';
import {
  LEVEL_MODEL,
  LevelSchema,
  type LevelDocument,
} from '../../../../src/adapters/persistence/mongo/level.schema.js';
import { MongoLeaderboardQuery } from '../../../../src/adapters/persistence/mongo/mongo-leaderboard-query.js';
import { MongoPersonalBestRepository } from '../../../../src/adapters/persistence/mongo/mongo-personal-best.repository.js';
import { MongoProgressRepository } from '../../../../src/adapters/persistence/mongo/mongo-progress.repository.js';
import { MongoLevelWriteReadiness } from '../../../../src/adapters/persistence/mongo/mongo-level-write-readiness.js';
import { GameCatalog } from '../../../../src/application/game-catalog.js';
import {
  BestScoreProgressModel,
  LevelProgressModel,
} from '../../../../src/application/progress/progress-model.js';
import type { ProgressInput } from '../../../../src/application/ports/progress-repository.js';
import { CreateLevelUseCase } from '../../../../src/application/use-cases/create-level.use-case.js';
import { ReplaceLevelUseCase } from '../../../../src/application/use-cases/replace-level.use-case.js';
import { GetGameProgressUseCase } from '../../../../src/application/use-cases/get-game-progress.use-case.js';
import { GetLeaderboardUseCase } from '../../../../src/application/use-cases/get-leaderboard.use-case.js';
import { GetLevelUseCase } from '../../../../src/application/use-cases/get-level.use-case.js';
import { ListLevelsUseCase } from '../../../../src/application/use-cases/list-levels.use-case.js';
import { QueryLeaderboardUseCase } from '../../../../src/application/use-cases/query-leaderboard.use-case.js';
import {
  SubmitScoreUseCase,
  type SubmitScoreInput,
} from '../../../../src/application/use-cases/submit-score.use-case.js';
import { SyncPlayerProgressUseCase } from '../../../../src/application/use-cases/sync-player-progress.use-case.js';
import { GameId } from '../../../../src/domain/game/game-id.js';
import { LevelId } from '../../../../src/domain/level/level-id.js';
import type { Level } from '../../../../src/domain/level/level.js';
import { Count } from '../../../../src/domain/shared/count.js';
import { Optional } from '../../../../src/domain/shared/optional.js';
import { UserId } from '../../../../src/domain/user/user-id.js';
import { createLevelRepository } from '../../../../src/infrastructure/levels/create-level-repository.js';
import { createLevelValidator } from '../../../../src/infrastructure/levels/create-level-validator.js';
import { IntegrationPersistenceMother } from './integration-persistence.mother.js';

const fixedTime = new Date('2026-12-02T12:00:00.000Z');

export interface ScoreSnapshot {
  readonly personalBest: boolean;
  readonly playerId: string;
  readonly gameId: string;
  readonly levelId: string | null;
  readonly score: number;
  readonly achievedAt: string;
}

export interface ProgressSnapshot {
  readonly gameId: string;
  readonly bestScore: number | null;
  readonly levels: readonly {
    readonly id: string;
    readonly completed: boolean;
    readonly stars: number;
    readonly score: number;
  }[];
  readonly updatedAt: string | null;
}

export interface LevelSnapshot {
  readonly id: string;
  readonly gameId: string;
  readonly order: number;
  readonly name: { readonly es: string; readonly en: string };
  readonly board: {
    readonly topology: string;
    readonly cells: readonly (readonly number[])[];
  };
  readonly sectionKey: string;
}

export interface PersistedLevelSnapshot extends LevelSnapshot {
  readonly section: { readonly key: string; readonly payload: unknown };
}

export interface PersistedProgressSnapshot {
  readonly userId: string;
  readonly gameId: string;
  readonly bestScore: number | null;
  readonly levels: readonly {
    readonly levelId: string;
    readonly completed: boolean;
    readonly stars: number;
    readonly bestScore: number;
  }[];
  readonly updatedAt: string;
}

/** Real use cases and Mongo adapters against the runner's disposable URI. */
export class PersistenceTestAPI {
  private client?: MongoClient;
  private db?: Db;
  private connection?: Connection;
  private levelModel?: Model<LevelDocument>;
  private levels?: ReturnType<typeof createLevelRepository>;
  private progress?: MongoProgressRepository;
  private scores?: MongoPersonalBestRepository;
  private catalog?: GameCatalog;
  private pendingScore?: SubmitScoreInput;
  private scoreResultValue?: ScoreSnapshot;
  private progressResultValue?: ProgressSnapshot;
  private levelResultValue?: LevelSnapshot;
  private listedLevelsValue: readonly LevelSnapshot[] = [];
  private rankingResultValue?: {
    readonly scope: {
      readonly gameId: string;
      readonly levelId: string | null;
    };
    readonly entries: readonly {
      readonly username: string;
      readonly score: number;
      readonly achievedAt: string;
      readonly rank: number;
    }[];
  };

  async open(): Promise<this> {
    try {
      this.client = await new MongoClient(inject('mongoUri')).connect();
      this.db = this.client.db(`persistence-${randomUUID()}`);
      this.connection = await createConnection(inject('mongoUri'), {
        dbName: this.db.databaseName,
      }).asPromise();
      this.levelModel = this.connection.model<LevelDocument>(
        LEVEL_MODEL,
        LevelSchema,
      );
      await this.levelModel.init();
      await this.db
        .collection<ProgressDocument>(PROGRESS_COLLECTION)
        .createIndex(PROGRESS_KEY, {
          unique: true,
          collation: PROGRESS_COLLATION,
        });
      await this.db
        .collection<PersonalBestDocument>(PERSONAL_BEST_COLLECTION)
        .createIndex(PERSONAL_BEST_KEY, {
          unique: true,
          collation: { locale: 'simple' },
        });
      this.levels = createLevelRepository(this.levelModel);
      this.progress = new MongoProgressRepository(
        this.db.collection<ProgressDocument>(PROGRESS_COLLECTION),
        { now: () => fixedTime },
      );
      this.scores = new MongoPersonalBestRepository(
        this.db.collection<PersonalBestDocument>(PERSONAL_BEST_COLLECTION),
        { now: () => fixedTime },
      );
      const scoreModel = new BestScoreProgressModel();
      this.catalog = new GameCatalog([
        { game: GameId.of('hexa-lines'), model: scoreModel, ranking: 'game' },
        { game: GameId.of('hexa-merge'), model: scoreModel, ranking: 'game' },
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
      return this;
    } catch (error) {
      await this.close();
      throw error;
    }
  }

  async close(): Promise<void> {
    try {
      await this.connection?.dropDatabase();
    } finally {
      await Promise.all([this.connection?.close(), this.client?.close()]);
      this.connection = undefined;
      this.client = undefined;
    }
  }

  givenGameScore(
    score: number,
    playerId = 'player-1',
    gameId = 'hexa-lines',
  ): void {
    this.pendingScore = IntegrationPersistenceMother.scoreAttempt(
      score,
      playerId,
      gameId,
    );
  }

  givenLevelScore(score: number, playerId: string, levelId: string): void {
    this.pendingScore = IntegrationPersistenceMother.scoreAttempt(
      score,
      playerId,
      'hexa-fit',
      levelId,
    );
  }

  async whenScoreIsSubmitted(): Promise<void> {
    const result = await new SubmitScoreUseCase(
      this.catalog!,
      this.levels!,
      this.scores!,
    ).execute(this.pendingScore!);
    this.scoreResultValue = this.scoreSnapshot(result);
  }

  scoreResult(): ScoreSnapshot {
    if (!this.scoreResultValue) throw new Error('No score result is available');
    return this.scoreResultValue;
  }

  async persistedScore(gameId: string, levelId: string | null, userId: string) {
    const value = await this.db!.collection<PersonalBestDocument>(
      PERSONAL_BEST_COLLECTION,
    ).findOne({ gameId, levelId, userId }, { projection: { _id: 0 } });
    return value
      ? { ...value, achievedAt: value.achievedAt.toISOString() }
      : null;
  }

  async scoreCount(): Promise<number> {
    return this.db!.collection(PERSONAL_BEST_COLLECTION).countDocuments();
  }

  givenProgressScore(
    score: number,
    player = 'player-1',
    game = 'hexa-lines',
  ): void {
    this.pendingProgress = IntegrationPersistenceMother.progressScore(
      score,
      player,
      game,
    );
  }

  private pendingProgress?: ProgressInput;

  async whenProgressIsSynced(): Promise<void> {
    const result = await new SyncPlayerProgressUseCase(
      this.progress!,
      this.catalog!,
      this.levels!,
    ).execute(this.pendingProgress!);
    this.progressResultValue = this.progressSnapshot(result);
  }

  progressResult(): ProgressSnapshot {
    if (!this.progressResultValue)
      throw new Error('No progress result is available');
    return this.progressResultValue;
  }

  async whenProgressIsRead(userId: string, gameId: string): Promise<void> {
    const result = await new GetGameProgressUseCase(
      this.progress!,
      this.catalog!,
    ).execute({ userId: UserId.of(userId), gameId: GameId.of(gameId) });
    this.progressResultValue = this.progressSnapshot(result);
  }

  async progressGameIds(userId: string): Promise<string[]> {
    return (await this.progress!.listForUser(UserId.of(userId)))
      .map((item) => item.gameId.toString())
      .sort();
  }

  async persistedProgress(
    userId: string,
    gameId: string,
  ): Promise<PersistedProgressSnapshot | null> {
    const value = await this.db!.collection<ProgressDocument>(
      PROGRESS_COLLECTION,
    ).findOne({ userId, gameId }, { projection: { _id: 0, revision: 0 } });
    return value
      ? {
          userId: value.userId,
          gameId: value.gameId,
          bestScore: value.bestScore,
          levels: value.levels.map((level) => ({
            levelId: level.levelId,
            completed: level.completed,
            stars: level.stars,
            bestScore: level.bestScore,
          })),
          updatedAt: value.updatedAt.toISOString(),
        }
      : null;
  }

  givenFitLevel(id: string, order: number, name: string): void {
    this.pendingLevel = IntegrationPersistenceMother.fitLevel(id, order, name);
  }

  givenSortLevel(id: string, order: number, name: string): void {
    this.pendingLevel = IntegrationPersistenceMother.sortLevel(id, order, name);
  }

  private pendingLevel?: Level;

  async whenLevelIsCreated(): Promise<void> {
    const readiness = new MongoLevelWriteReadiness(this.levelModel!);
    const result = await new CreateLevelUseCase(
      this.levels!,
      readiness,
    ).execute(this.pendingLevel!);
    this.levelResultValue = this.levelSnapshot(result);
  }

  async whenLevelIsReplaced(): Promise<void> {
    const readiness = new MongoLevelWriteReadiness(this.levelModel!);
    const result = await new ReplaceLevelUseCase(
      this.levels!,
      readiness,
    ).execute(this.pendingLevel!);
    this.levelResultValue = this.levelSnapshot(result);
  }

  async whenLevelIsRead(id: string): Promise<void> {
    this.levelResultValue = this.levelSnapshot(
      await new GetLevelUseCase(this.levels!).execute(LevelId.of(id)),
    );
  }

  levelResult(): LevelSnapshot {
    if (!this.levelResultValue) throw new Error('No level result is available');
    return this.levelResultValue;
  }

  async whenLevelsAreListed(gameId: string): Promise<void> {
    const levels = await new ListLevelsUseCase(
      this.levels!,
      createLevelValidator(),
    ).execute(GameId.of(gameId));
    this.listedLevelsValue = levels.map((level) => this.levelSnapshot(level));
  }

  listedLevelIds(): string[] {
    return this.listedLevelsValue.map((level) => level.id);
  }

  async persistedLevel(id: string): Promise<PersistedLevelSnapshot | null> {
    const value = await this.levelModel!.findById(id)
      .lean<LevelDocument>()
      .exec();
    return value
      ? {
          id: value._id,
          gameId: value.gameId,
          order: value.order,
          name: value.name,
          board: value.board,
          sectionKey: value.section.key,
          section: value.section,
        }
      : null;
  }

  async seedUser(id: string, username: string): Promise<void> {
    await this.db!.collection<{
      _id: string;
      username: string;
      passwordHash: string;
      role: string;
      createdAt: Date;
    }>('users').insertOne({
      _id: id,
      username,
      passwordHash: 'test-only',
      role: 'user',
      createdAt: fixedTime,
    });
  }

  async givenGameLeaderboard(): Promise<void> {
    for (const candidate of IntegrationPersistenceMother.gameRankingCandidates()) {
      const userId = `player-${candidate.username}`;
      await this.seedUser(userId, candidate.username);
      this.givenGameScore(candidate.score, userId, 'hexa-merge');
      await this.whenScoreIsSubmitted();
    }
    await this.seedUser('other-game-player', 'othergame');
    this.givenGameScore(999, 'other-game-player', 'hexa-lines');
    await this.whenScoreIsSubmitted();
    this.givenFitLevel('fit-001', 1, 'Level ranking only');
    await this.whenLevelIsCreated();
    await this.seedUser('other-level-player', 'otherlevel');
    this.givenLevelScore(1500, 'other-level-player', 'fit-001');
    await this.whenScoreIsSubmitted();
  }

  async whenRankingIsRequested(
    gameId: string,
    levelId: string | null,
    limit: number,
  ): Promise<void> {
    const result = await new QueryLeaderboardUseCase(
      this.catalog!,
      this.levels!,
      new GetLeaderboardUseCase(new MongoLeaderboardQuery(this.db!)),
    ).execute({
      gameId: GameId.of(gameId),
      levelId:
        levelId === null ? Optional.empty() : Optional.of(LevelId.of(levelId)),
      limit: Count.of(limit),
    });
    this.rankingResultValue = {
      scope: {
        gameId: result.scope.gameId.toString(),
        levelId: result.scope.levelId.isPresent()
          ? result.scope.levelId.get().toString()
          : null,
      },
      entries: result.entries.map((entry) => ({
        username: entry.username.toString(),
        score: entry.score.toNumber(),
        achievedAt: entry.achievedAt.toDate().toISOString(),
        rank: entry.rank.toNumber(),
      })),
    };
  }

  rankingResult() {
    if (!this.rankingResultValue)
      throw new Error('No ranking result is available');
    return this.rankingResultValue;
  }

  private scoreSnapshot(
    result: Awaited<ReturnType<SubmitScoreUseCase['execute']>>,
  ): ScoreSnapshot {
    return {
      personalBest: result.personalBest,
      playerId: result.record.playerId.toString(),
      gameId: result.record.scope.gameId.toString(),
      levelId: result.record.scope.levelId.isPresent()
        ? result.record.scope.levelId.get().toString()
        : null,
      score: result.record.score.toNumber(),
      achievedAt: result.record.achievedAt.toDate().toISOString(),
    };
  }

  private progressSnapshot(
    result: Awaited<ReturnType<GetGameProgressUseCase['execute']>>,
  ): ProgressSnapshot {
    return {
      gameId: result.gameId.toString(),
      bestScore: result.bestScore.isPresent()
        ? result.bestScore.get().toNumber()
        : null,
      levels: result.levels.map((level) => ({
        id: level.levelId.toString(),
        completed: level.completed,
        stars: level.stars.toNumber(),
        score: level.bestScore.toNumber(),
      })),
      updatedAt: result.updatedAt.isPresent()
        ? result.updatedAt.get().toISOString()
        : null,
    };
  }

  private levelSnapshot(level: Level): LevelSnapshot {
    return {
      id: level.id.toString(),
      gameId: level.gameId.toString(),
      order: level.order.toNumber(),
      name: level.name.toRecord(),
      board: {
        topology: level.board.topology.toString(),
        cells: level.board.cells.map((cell) => cell.toArray()),
      },
      sectionKey: level.section.sectionKey().toString(),
    };
  }
}
