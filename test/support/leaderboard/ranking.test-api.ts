import { expect } from 'vitest';
import type {
  ILeaderboardQuery,
  LeaderboardCandidate,
} from '../../../src/application/ports/leaderboard-query.js';
import {
  GetLeaderboardUseCase,
  type LeaderboardEntry,
} from '../../../src/application/use-cases/get-leaderboard.use-case.js';
import { GameId } from '../../../src/domain/game/game-id.js';
import { RankingScope } from '../../../src/domain/score/ranking-scope.js';
import { Count } from '../../../src/domain/shared/count.js';
import {
  LeaderboardMother,
  type CandidateExample,
} from './leaderboard.mother.js';

export interface RankingEntrySnapshot extends CandidateExample {
  readonly rank: number;
}

export interface RankingScopeSnapshot {
  readonly gameId: string;
  readonly levelId: string | null;
}

export class RankingUnavailableError extends Error {}

export function candidatesFrom(
  examples: readonly CandidateExample[],
): LeaderboardCandidate[] {
  return LeaderboardMother.candidates(examples);
}

export function scopeSnapshot(scope: RankingScope): RankingScopeSnapshot {
  return {
    gameId: scope.gameId.toString(),
    levelId: scope.levelId.isPresent() ? scope.levelId.get().toString() : null,
  };
}

export function entrySnapshots(
  entries: readonly LeaderboardEntry[],
): RankingEntrySnapshot[] {
  return entries.map((entry) => ({
    username: entry.username.toString(),
    score: entry.score.toNumber(),
    achievedAt: entry.achievedAt.toDate().toISOString(),
    rank: entry.rank.toNumber(),
  }));
}

export class RankingQueryStub implements ILeaderboardQuery {
  requestedScope: RankingScopeSnapshot | null = null;
  requestedLimit: number | null = null;

  constructor(
    private readonly candidates: readonly LeaderboardCandidate[],
    private readonly unavailable = false,
  ) {}

  read(
    scope: RankingScope,
    limit: Count,
  ): Promise<readonly LeaderboardCandidate[]> {
    this.requestedScope = scopeSnapshot(scope);
    this.requestedLimit = limit.toNumber();
    if (this.unavailable) return Promise.reject(new RankingUnavailableError());
    // The port supplies an already ordered prefix. It does not assign ranks.
    return Promise.resolve(this.candidates.slice(0, limit.toNumber()));
  }
}

export class RankingTestAPI {
  private examples: CandidateExample[] = LeaderboardMother.emptyRanking();
  private limit = 10;
  private unavailable = false;
  private query: RankingQueryStub | null = null;
  private result: RankingEntrySnapshot[] | null = null;
  private failure: unknown;

  givenPlayersTiedOnScoreAndTime(): this {
    this.examples = LeaderboardMother.exactTie();
    return this;
  }

  givenEqualScoresAchievedAtDifferentTimes(): this {
    this.examples = LeaderboardMother.equalScoresAtDifferentTimes();
    return this;
  }

  givenNoRecordedScores(): this {
    this.examples = LeaderboardMother.emptyRanking();
    return this;
  }

  givenOneRequestedPlace(): this {
    this.limit = 1;
    return this;
  }

  givenRankingUnavailable(): this {
    this.unavailable = true;
    return this;
  }

  async whenRankingIsRead(): Promise<this> {
    this.query = new RankingQueryStub(
      candidatesFrom(this.examples),
      this.unavailable,
    );
    const useCase = new GetLeaderboardUseCase(this.query);
    try {
      this.result = entrySnapshots(
        await useCase.execute({
          scope: RankingScope.forGame(GameId.of('hexa-merge')),
          limit: Count.of(this.limit),
        }),
      );
    } catch (error) {
      this.failure = error;
    }
    return this;
  }

  entries(): RankingEntrySnapshot[] | null {
    if (this.failure && !(this.failure instanceof RankingUnavailableError)) {
      throw this.failure;
    }
    return this.result;
  }

  failureKind(): 'RANKING_UNAVAILABLE' | null {
    if (this.failure instanceof RankingUnavailableError) {
      return 'RANKING_UNAVAILABLE';
    }
    if (this.failure) throw this.failure;
    return null;
  }

  requestedLimit(): number | null {
    return this.query?.requestedLimit ?? null;
  }
  thenTiedPlayersShouldShareTheirPlace(): void {
    expect(this.entries()).toEqual([
      {
        username: 'alice',
        score: 120,
        achievedAt: '2026-11-01T10:00:00.000Z',
        rank: 1,
      },
      {
        username: 'bruno',
        score: 120,
        achievedAt: '2026-11-01T10:00:00.000Z',
        rank: 1,
      },
      {
        username: 'carol',
        score: 90,
        achievedAt: '2026-11-01T11:00:00.000Z',
        rank: 3,
      },
    ]);
    expect(this.failureKind()).toBeNull();
  }

  thenEarlierAchievementsShouldHaveDistinctPlaces(): void {
    expect(this.entries()).toEqual([
      {
        username: 'alice',
        score: 120,
        achievedAt: '2026-11-01T10:00:00.000Z',
        rank: 1,
      },
      {
        username: 'bruno',
        score: 120,
        achievedAt: '2026-11-01T11:00:00.000Z',
        rank: 2,
      },
    ]);
  }

  thenOnlyTheRequestedPlacesShouldBeReturned(): void {
    expect(this.entries()).toEqual([
      {
        username: 'alice',
        score: 120,
        achievedAt: '2026-11-01T10:00:00.000Z',
        rank: 1,
      },
    ]);
    expect(this.requestedLimit()).toBe(1);
  }

  thenTheRankingShouldBeEmpty(): void {
    expect(this.entries()).toEqual([]);
    expect(this.failureKind()).toBeNull();
  }

  thenTheUnavailableRankingShouldHaveNoPartialResult(): void {
    expect(this.failureKind()).toBe('RANKING_UNAVAILABLE');
    expect(this.entries()).toBeNull();
  }
}
