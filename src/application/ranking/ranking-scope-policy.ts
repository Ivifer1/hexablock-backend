import type { GameId } from '../../domain/game/game-id.js';
import type { LevelId } from '../../domain/level/level-id.js';
import { RankingScope } from '../../domain/score/ranking-scope.js';
import type { Optional } from '../../domain/shared/optional.js';
import type { ILevelRepository } from '../ports/level-repository.js';

export class RankingScopeViolationError extends Error {}

export interface IRankingScopePolicy {
  resolve(
    gameId: GameId,
    levelId: Optional<LevelId>,
    levels: Pick<ILevelRepository, 'findById'>,
  ): Promise<RankingScope>;
}

export class GameWideRankingScopePolicy implements IRankingScopePolicy {
  async resolve(
    gameId: GameId,
    levelId: Optional<LevelId>,
  ): Promise<RankingScope> {
    if (levelId.isPresent()) {
      throw new RankingScopeViolationError(
        'A game ranking does not accept a level ID',
      );
    }
    return RankingScope.forGame(gameId);
  }
}

export class PerLevelRankingScopePolicy implements IRankingScopePolicy {
  async resolve(
    gameId: GameId,
    levelId: Optional<LevelId>,
    levels: Pick<ILevelRepository, 'findById'>,
  ): Promise<RankingScope> {
    if (!levelId.isPresent()) {
      throw new RankingScopeViolationError(
        'A level ID is required for this game',
      );
    }
    const id = levelId.get();
    const level = await levels.findById(id);
    if (!level.isPresent() || !level.get().gameId.equals(gameId)) {
      throw new RankingScopeViolationError(
        'The level must belong to the requested game',
      );
    }
    return RankingScope.forLevel(gameId, id);
  }
}
