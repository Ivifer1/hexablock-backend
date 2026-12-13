import { expect } from 'vitest';
import { GameCatalog } from '../../../src/application/game-catalog.js';
import {
  BestScoreProgressModel,
  LevelProgressModel,
} from '../../../src/application/progress/progress-model.js';
import { GetLeaderboardUseCase } from '../../../src/application/use-cases/get-leaderboard.use-case.js';
import {
  LeaderboardScopeError,
  QueryLeaderboardUseCase,
} from '../../../src/application/use-cases/query-leaderboard.use-case.js';
import { GameId } from '../../../src/domain/game/game-id.js';
import { LevelId } from '../../../src/domain/level/level-id.js';
import type { Level } from '../../../src/domain/level/level.js';
import { Count } from '../../../src/domain/shared/count.js';
import { DomainError } from '../../../src/domain/shared/domain-error.js';
import { Optional } from '../../../src/domain/shared/optional.js';
import {
  LeaderboardMother,
  type RankingLevelExample,
  type RankingRequestExample,
} from './leaderboard.mother.js';
import {
  candidatesFrom,
  entrySnapshots,
  RankingQueryStub,
  scopeSnapshot,
  type RankingEntrySnapshot,
  type RankingScopeSnapshot,
} from './ranking.test-api.js';

export class QueryRankingTestAPI {
  private request: RankingRequestExample = LeaderboardMother.gameRanking();
  private storedLevel: RankingLevelExample | null = null;
  private query: RankingQueryStub | null = null;
  private result: {
    readonly scope: RankingScopeSnapshot;
    readonly entries: readonly RankingEntrySnapshot[];
  } | null = null;
  private failure: unknown;

  givenGameRanking(): this {
    this.request = LeaderboardMother.gameRanking();
    return this;
  }

  givenLevelRanking(): this {
    this.request = LeaderboardMother.levelRanking();
    this.storedLevel = LeaderboardMother.matchingLevel();
    return this;
  }

  givenLevelOnGameRanking(): this {
    this.request = {
      ...LeaderboardMother.gameRanking(),
      levelId: 'fit-001',
    };
    return this;
  }

  givenNoLevelOnLevelRanking(): this {
    this.request = { ...LeaderboardMother.levelRanking(), levelId: null };
    return this;
  }

  givenMissingLevel(): this {
    this.request = LeaderboardMother.levelRanking();
    this.storedLevel = null;
    return this;
  }

  givenLevelFromAnotherGame(): this {
    this.request = LeaderboardMother.levelRanking();
    this.storedLevel = LeaderboardMother.levelFromAnotherGame();
    return this;
  }

  givenUnknownGame(): this {
    this.request = {
      ...LeaderboardMother.gameRanking(),
      gameId: 'unregistered-game',
    };
    return this;
  }

  async whenRankingIsRequested(): Promise<this> {
    const scoreModel = new BestScoreProgressModel();
    const catalog = new GameCatalog([
      { game: GameId.of('hexa-merge'), model: scoreModel, ranking: 'game' },
      {
        game: GameId.of('hexa-fit'),
        model: new LevelProgressModel(Count.of(3)),
        ranking: 'level',
      },
    ]);
    const level = this.buildStoredLevel();
    const levels = {
      findById: (id: LevelId): Promise<Optional<Level>> =>
        Promise.resolve(
          level && level.id.equals(id) ? Optional.of(level) : Optional.empty(),
        ),
    };
    this.query = new RankingQueryStub(
      candidatesFrom(LeaderboardMother.onePlayer()),
    );
    const useCase = new QueryLeaderboardUseCase(
      catalog,
      levels,
      new GetLeaderboardUseCase(this.query),
    );
    try {
      const result = await useCase.execute({
        gameId: GameId.of(this.request.gameId),
        levelId:
          this.request.levelId === null
            ? Optional.empty()
            : Optional.of(LevelId.of(this.request.levelId)),
        limit: Count.of(this.request.limit),
      });
      this.result = {
        scope: scopeSnapshot(result.scope),
        entries: entrySnapshots(result.entries),
      };
    } catch (error) {
      this.failure = error;
    }
    return this;
  }

  resultSnapshot() {
    this.assertExpectedFailure();
    return this.result;
  }

  requestedScope(): RankingScopeSnapshot | null {
    return this.query?.requestedScope ?? null;
  }

  requestedLimit(): number | null {
    return this.query?.requestedLimit ?? null;
  }

  failureCode(): string | null {
    if (this.failure instanceof LeaderboardScopeError) {
      return 'INVALID_RANKING_SCOPE';
    }
    if (this.failure instanceof DomainError) return this.failure.code;
    if (this.failure) throw this.failure;
    return null;
  }

  private assertExpectedFailure(): void {
    if (
      this.failure &&
      !(this.failure instanceof LeaderboardScopeError) &&
      !(this.failure instanceof DomainError)
    ) {
      throw this.failure;
    }
  }

  private buildStoredLevel(): Level | null {
    if (!this.storedLevel) return null;
    return LeaderboardMother.storedLevel(this.storedLevel);
  }
  thenTheGameRankingShouldBeReturned(): void {
    this.assertRankingReturned({ gameId: 'hexa-merge', levelId: null });
    expect(this.requestedLimit()).toBe(10);
  }
  thenTheLevelRankingShouldBeReturned(): void {
    this.assertRankingReturned({ gameId: 'hexa-fit', levelId: 'fit-001' });
  }
  private assertRankingReturned(scope: RankingScopeSnapshot): void {
    expect(this.failureCode()).toBeNull();
    expect(this.requestedScope()).toEqual(scope);
    expect(this.resultSnapshot()).toEqual({
      scope,
      entries: [
        {
          username: 'alice',
          score: 120,
          achievedAt: '2026-11-01T10:00:00.000Z',
          rank: 1,
        },
      ],
    });
  }
  thenTheGlobalRankingShouldRejectALevel(): void {
    expect(this.failureCode()).toBe('INVALID_RANKING_SCOPE');
    expect(this.resultSnapshot()).toBeNull();
    expect(this.requestedScope()).toBeNull();
  }

  thenTheRequiredLevelShouldBeReported(): void {
    expect(this.failureCode()).toBe('INVALID_RANKING_SCOPE');
    expect(this.resultSnapshot()).toBeNull();
    expect(this.requestedScope()).toBeNull();
  }

  thenTheMissingLevelShouldBeRejected(): void {
    expect(this.failureCode()).toBe('INVALID_RANKING_SCOPE');
    expect(this.resultSnapshot()).toBeNull();
    expect(this.requestedScope()).toBeNull();
  }

  thenTheOtherGamesLevelShouldBeRejected(): void {
    expect(this.failureCode()).toBe('INVALID_RANKING_SCOPE');
    expect(this.resultSnapshot()).toBeNull();
    expect(this.requestedScope()).toBeNull();
  }

  thenTheUnknownGameShouldBeRejected(): void {
    expect(this.failureCode()).toBe('GAME_NOT_FOUND');
    expect(this.resultSnapshot()).toBeNull();
    expect(this.requestedScope()).toBeNull();
  }
}
