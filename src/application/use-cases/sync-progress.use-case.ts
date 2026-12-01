import { GameId } from '../../domain/game/game-id.js';
import { GameProgress } from '../../domain/progress/progress.js';
import { UserId } from '../../domain/user/user-id.js';
import type { IClock } from '../ports/clock.js';
import type { IProgressRepository } from '../ports/progress-repository.js';
import type { IUseCase } from '../use-case.js';
import {
  type ProgressDto,
  type SyncProgressInput,
  toProgressDto,
} from './progress.models.js';

export class SyncProgressUseCase implements IUseCase<SyncProgressInput, ProgressDto> {
  constructor(
    private readonly repository: IProgressRepository,
    private readonly clock: IClock,
  ) {}

  async execute(input: SyncProgressInput): Promise<ProgressDto> {
    const userId = UserId.of(input.userId);
    const gameId = GameId.of(input.gameId);
    const now = this.clock.now();
    const stored = await this.repository.findByUserAndGame(userId, gameId);
    const current = stored.isPresent()
      ? stored.get()
      : GameProgress.empty(userId, gameId, now);
    const merged = current.merge(
      { bestScore: input.bestScore, levels: input.levels },
      now,
    );
    await this.repository.save(merged);
    return toProgressDto(merged);
  }
}
