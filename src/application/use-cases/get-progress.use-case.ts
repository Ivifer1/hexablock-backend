import { GameId } from '../../domain/game/game-id.js';
import { GameProgress } from '../../domain/progress/progress.js';
import { UserId } from '../../domain/user/user-id.js';
import type { IClock } from '../ports/clock.js';
import type { IProgressRepository } from '../ports/progress-repository.js';
import type { IUseCase } from '../use-case.js';
import {
  type GetProgressInput,
  type ProgressDto,
  toProgressDto,
} from './progress.models.js';

export class GetProgressUseCase implements IUseCase<GetProgressInput, ProgressDto> {
  constructor(
    private readonly repository: IProgressRepository,
    private readonly clock: IClock,
  ) {}

  async execute(input: GetProgressInput): Promise<ProgressDto> {
    const userId = UserId.of(input.userId);
    const gameId = GameId.of(input.gameId);
    const stored = await this.repository.findByUserAndGame(userId, gameId);
    const progress = stored.isPresent()
      ? stored.get()
      : GameProgress.empty(userId, gameId, this.clock.now());
    return toProgressDto(progress);
  }
}
