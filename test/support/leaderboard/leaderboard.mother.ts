import type { LeaderboardCandidate } from '../../../src/application/ports/leaderboard-query.js';
import { AchievedAt } from '../../../src/domain/score/achieved-at.js';
import { Score } from '../../../src/domain/score/score.js';
import { Username } from '../../../src/domain/user/username.js';
import { LevelOperationsMother } from '../levels/level-operations.mother.js';
export interface CandidateExample {
  readonly username: string;
  readonly score: number;
  readonly achievedAt: string;
}

export interface RankingRequestExample {
  readonly gameId: string;
  readonly levelId: string | null;
  readonly limit: number;
}

export interface RankingLevelExample {
  readonly id: string;
  readonly gameId: string;
}

export class LeaderboardMother {
  static candidates(
    examples: readonly CandidateExample[],
  ): LeaderboardCandidate[] {
    return examples.map((example) => ({
      username: Username.of(example.username),
      score: Score.of(example.score),
      achievedAt: AchievedAt.of(new Date(example.achievedAt)),
    }));
  }
  static storedLevel(example: RankingLevelExample) {
    return LevelOperationsMother.definition(
      example.id,
      example.gameId,
      'Ranking level',
    );
  }

  static exactTie(): CandidateExample[] {
    return [
      { username: 'alice', score: 120, achievedAt: '2026-11-01T10:00:00.000Z' },
      { username: 'bruno', score: 120, achievedAt: '2026-11-01T10:00:00.000Z' },
      { username: 'carol', score: 90, achievedAt: '2026-11-01T11:00:00.000Z' },
    ];
  }

  static equalScoresAtDifferentTimes(): CandidateExample[] {
    return [
      { username: 'alice', score: 120, achievedAt: '2026-11-01T10:00:00.000Z' },
      { username: 'bruno', score: 120, achievedAt: '2026-11-01T11:00:00.000Z' },
    ];
  }

  static onePlayer(): CandidateExample[] {
    return [
      { username: 'alice', score: 120, achievedAt: '2026-11-01T10:00:00.000Z' },
    ];
  }

  static emptyRanking(): CandidateExample[] {
    return [];
  }

  static gameRanking(): RankingRequestExample {
    return { gameId: 'hexa-merge', levelId: null, limit: 10 };
  }

  static levelRanking(): RankingRequestExample {
    return { gameId: 'hexa-fit', levelId: 'fit-001', limit: 10 };
  }

  static matchingLevel(): RankingLevelExample {
    return { id: 'fit-001', gameId: 'hexa-fit' };
  }

  static levelFromAnotherGame(): RankingLevelExample {
    return { id: 'fit-001', gameId: 'hexa-sort' };
  }
}
