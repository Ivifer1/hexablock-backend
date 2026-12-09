import type { GameId } from '../../domain/game/game-id.js';
import { Optional } from '../../domain/shared/optional.js';
import type { UserId } from '../../domain/user/user-id.js';
import type { IProgressRepository } from '../ports/progress-repository.js';
import type { IGameProgressCatalog } from '../game-catalog.js';
import {
  toProgressView,
  type ProgressView,
} from '../progress/progress-view.js';
import type { IUseCase } from '../use-case.js';

export interface GetGameProgressInput {
  readonly userId: UserId;
  readonly gameId: GameId;
}

export class GetGameProgressUseCase
  implements IUseCase<GetGameProgressInput, ProgressView>
{
  constructor(
    private readonly progress: IProgressRepository,
    private readonly catalog: IGameProgressCatalog,
  ) {}

  async execute(input: GetGameProgressInput): Promise<ProgressView> {
    const model = this.catalog.modelFor(input.gameId);
    const saved = await this.progress.find(input.userId, input.gameId);
    if (saved.isPresent()) return toProgressView(saved.get());
    return {
      gameId: input.gameId,
      bestScore: model.emptyBestScore(),
      levels: [],
      updatedAt: Optional.empty(),
    };
  }
}
