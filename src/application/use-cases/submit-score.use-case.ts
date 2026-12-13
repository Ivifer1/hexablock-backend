import type { IGameRankingCatalog } from '../game-catalog.js';
import type { ILevelRepository } from '../ports/level-repository.js';
import type {
  IPersonalBestRepository,
  PersonalBestResult,
} from '../ports/personal-best-repository.js';
import { RankingScopeViolationError } from '../ranking/ranking-scope-policy.js';
import { DomainError } from '../../domain/shared/domain-error.js';
import { ErrorCode } from '../../domain/shared/error-code.js';
import type { GameId } from '../../domain/game/game-id.js';
import type { LevelId } from '../../domain/level/level-id.js';
import type { Score } from '../../domain/score/score.js';
import type { RankingScope } from '../../domain/score/ranking-scope.js';
import type { UserId } from '../../domain/user/user-id.js';
import { Optional } from '../../domain/shared/optional.js';
import { ScoreInputError } from './score-input.error.js';
import type { IUseCase } from '../use-case.js';

export interface SubmitScoreInput {
  readonly playerId: UserId;
  readonly gameId: GameId;
  readonly score: Score;
  readonly levelId: Optional<LevelId>;
}

export class SubmitScoreUseCase
  implements IUseCase<SubmitScoreInput, PersonalBestResult>
{
  constructor(
    private readonly catalog: IGameRankingCatalog,
    private readonly levels: Pick<ILevelRepository, 'findById'>,
    private readonly records: IPersonalBestRepository,
  ) {}

  async execute(input: SubmitScoreInput): Promise<PersonalBestResult> {
    const policy = this.catalog.rankingPolicyFor(input.gameId);
    let scope: RankingScope;
    try {
      scope = await policy.resolve(input.gameId, input.levelId, this.levels);
    } catch (error) {
      if (error instanceof RankingScopeViolationError) {
        throw new ScoreInputError('levelId', error.message);
      }
      throw error;
    }

    try {
      return await this.records.retain({
        playerId: input.playerId,
        scope,
        score: input.score,
      });
    } catch (error) {
      if (
        error instanceof DomainError &&
        error.code === ErrorCode.InvalidScore
      ) {
        throw new ScoreInputError('score', 'Expected a nonnegative safe integer');
      }
      throw error;
    }
  }
}
