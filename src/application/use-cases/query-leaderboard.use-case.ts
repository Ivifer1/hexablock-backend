import type { IGameRankingCatalog } from '../game-catalog.js';
import type { ILevelRepository } from '../ports/level-repository.js';
import {
  GlobalAudiencePolicy,
  LeaderboardAudienceRegistry,
} from '../leaderboard/leaderboard-audience.js';
import { RankingScopeViolationError } from '../ranking/ranking-scope-policy.js';
import type { GameId } from '../../domain/game/game-id.js';
import type { LevelId } from '../../domain/level/level-id.js';
import type { Optional } from '../../domain/shared/optional.js';
import type { Count } from '../../domain/shared/count.js';
import type { UserId } from '../../domain/user/user-id.js';
import type { RankingScope } from '../../domain/score/ranking-scope.js';
import type { IUseCase } from '../use-case.js';
import {
  GetLeaderboardUseCase,
  type LeaderboardEntry,
} from './get-leaderboard.use-case.js';

export class LeaderboardScopeError extends Error {}

export interface QueryLeaderboardInput {
  readonly gameId: GameId;
  readonly levelId: Optional<LevelId>;
  readonly limit: Count;
  readonly audience?: string;
  readonly requesterId?: UserId;
}

export interface QueryLeaderboardOutput {
  readonly scope: RankingScope;
  readonly entries: readonly LeaderboardEntry[];
}

const DEFAULT_AUDIENCE_REGISTRY = new LeaderboardAudienceRegistry([
  ['global', new GlobalAudiencePolicy()],
]);

export class QueryLeaderboardUseCase
  implements IUseCase<QueryLeaderboardInput, QueryLeaderboardOutput>
{
  constructor(
    private readonly catalog: IGameRankingCatalog,
    private readonly levels: Pick<ILevelRepository, 'findById'>,
    private readonly ranking: GetLeaderboardUseCase,
    private readonly audiences: LeaderboardAudienceRegistry = DEFAULT_AUDIENCE_REGISTRY,
  ) {}

  async execute(input: QueryLeaderboardInput): Promise<QueryLeaderboardOutput> {
    const audienceKey = input.audience ?? 'global';
    const audiencePolicy = this.audiences.policyFor(audienceKey);
    const scopePolicy = this.catalog.rankingPolicyFor(input.gameId);
    let scope: RankingScope;
    try {
      scope = await scopePolicy.resolve(
        input.gameId,
        input.levelId,
        this.levels,
      );
    } catch (error) {
      if (error instanceof RankingScopeViolationError) {
        throw new LeaderboardScopeError(error.message);
      }
      throw error;
    }
    const allowedParticipants =
      await audiencePolicy.resolveAllowedParticipants(input.requesterId);
    return {
      scope,
      entries: await this.ranking.execute({
        scope,
        limit: input.limit,
        ...(allowedParticipants !== null
          ? { participantIds: allowedParticipants }
          : {}),
      }),
    };
  }
}
