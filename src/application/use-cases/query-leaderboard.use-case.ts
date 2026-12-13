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
import { GetLeaderboardUseCase } from './get-leaderboard.use-case.js';

export class LeaderboardScopeError extends Error {}

const DEFAULT_AUDIENCE_REGISTRY = new LeaderboardAudienceRegistry([
  ['global', new GlobalAudiencePolicy()],
]);

export class QueryLeaderboardUseCase {
  constructor(
    private readonly catalog: IGameRankingCatalog,
    private readonly levels: Pick<ILevelRepository, 'findById'>,
    private readonly ranking: GetLeaderboardUseCase,
    private readonly audiences: LeaderboardAudienceRegistry = DEFAULT_AUDIENCE_REGISTRY,
  ) {}

  async execute(input: {
    gameId: GameId;
    levelId: Optional<LevelId>;
    limit: Count;
    audience?: string;
    requesterId?: UserId;
  }) {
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
