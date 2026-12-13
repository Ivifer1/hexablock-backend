import type { ILeaderboardQuery, LeaderboardCandidate } from '../ports/leaderboard-query.js';
import type { IUseCase } from '../use-case.js';
import type { RankingScope } from '../../domain/score/ranking-scope.js';
import { Count } from '../../domain/shared/count.js';
import type { UserId } from '../../domain/user/user-id.js';

export interface LeaderboardEntry extends LeaderboardCandidate {
  readonly rank: Count;
}

export interface GetLeaderboardInput {
  readonly scope: RankingScope;
  readonly limit: Count;
  readonly participantIds?: readonly UserId[];
}

export class GetLeaderboardUseCase
  implements IUseCase<GetLeaderboardInput, readonly LeaderboardEntry[]>
{
  constructor(private readonly query: ILeaderboardQuery) {}

  async execute(input: GetLeaderboardInput): Promise<readonly LeaderboardEntry[]> {
    const candidates = await this.query.read(
      input.scope,
      input.limit,
      input.participantIds,
    );
    let rank = Count.of(0);
    return candidates.map((candidate, index) => {
      const previous = candidates[index - 1];
      if (
        !previous ||
        candidate.score.toNumber() !== previous.score.toNumber() ||
        candidate.achievedAt.toDate().getTime() !== previous.achievedAt.toDate().getTime()
      ) {
        rank = Count.of(index + 1);
      }
      return { ...candidate, rank };
    });
  }
}
