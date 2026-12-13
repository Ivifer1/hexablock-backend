import type { GameId } from '../domain/game/game-id.js';
import { DomainError } from '../domain/shared/domain-error.js';
import { ErrorCode } from '../domain/shared/error-code.js';
import type { IProgressModel } from './progress/progress-model.js';
import {
  GameWideRankingScopePolicy,
  PerLevelRankingScopePolicy,
  type IRankingScopePolicy,
} from './ranking/ranking-scope-policy.js';

export type RankingKind = 'game' | 'level';

const BUILTIN_RANKING_POLICIES: Readonly<
  Record<RankingKind, IRankingScopePolicy>
> = {
  game: new GameWideRankingScopePolicy(),
  level: new PerLevelRankingScopePolicy(),
};

export interface IGameProgressCatalog {
  modelFor(game: GameId): IProgressModel;
}

export interface IGameRankingCatalog {
  rankingPolicyFor(game: GameId): IRankingScopePolicy;
}

export interface GameRegistration {
  readonly game: GameId;
  readonly model: IProgressModel;
  readonly ranking: RankingKind | IRankingScopePolicy;
}

export class GameCatalog implements IGameProgressCatalog, IGameRankingCatalog {
  private readonly registrations: readonly GameRegistration[];

  constructor(registrations: readonly GameRegistration[]) {
    this.registrations = [...registrations];
  }

  modelFor(game: GameId): IProgressModel {
    const found = this.registrations.find((entry) => entry.game.equals(game));
    if (!found) throw new DomainError(ErrorCode.ProgressGameNotFound);
    return found.model;
  }

  rankingPolicyFor(game: GameId): IRankingScopePolicy {
    const found = this.registrations.find((entry) => entry.game.equals(game));
    if (!found) throw new DomainError(ErrorCode.GameNotFound);
    return typeof found.ranking === 'string'
      ? BUILTIN_RANKING_POLICIES[found.ranking]
      : found.ranking;
  }
}
