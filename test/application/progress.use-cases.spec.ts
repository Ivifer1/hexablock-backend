import { describe, expect, it } from 'vitest';
import type { IClock } from '../../src/application/ports/clock.js';
import type { IProgressRepository } from '../../src/application/ports/progress-repository.js';
import { GetProgressUseCase } from '../../src/application/use-cases/get-progress.use-case.js';
import { ListProgressUseCase } from '../../src/application/use-cases/list-progress.use-case.js';
import { SyncProgressUseCase } from '../../src/application/use-cases/sync-progress.use-case.js';
import type { GameId } from '../../src/domain/game/game-id.js';
import type { GameProgress } from '../../src/domain/progress/progress.js';
import { Optional } from '../../src/domain/shared/optional.js';
import type { UserId } from '../../src/domain/user/user-id.js';

class InMemoryProgressRepository implements IProgressRepository {
  private readonly store = new Map<string, GameProgress>();

  async listByUser(userId: UserId): Promise<readonly GameProgress[]> {
    return [...this.store.values()].filter((p) => p.userId.equals(userId));
  }

  async findByUserAndGame(
    userId: UserId,
    gameId: GameId,
  ): Promise<Optional<GameProgress>> {
    const found = this.store.get(`${userId.toString()}::${gameId.toString()}`);
    return found ? Optional.of(found) : Optional.empty();
  }

  async save(progress: GameProgress): Promise<void> {
    this.store.set(
      `${progress.userId.toString()}::${progress.gameId.toString()}`,
      progress,
    );
  }
}

const FIXED_CLOCK: IClock = {
  now: () => new Date('2026-12-01T12:00:00.000Z'),
};

describe('Progress use cases', () => {
  it('should_return_empty_progress_dto_when_user_has_never_played_variant', async () => {
    const repo = new InMemoryProgressRepository();
    const getUseCase = new GetProgressUseCase(repo, FIXED_CLOCK);

    const dto = await getUseCase.execute({
      userId: 'user-1',
      gameId: 'hexa-lines',
    });

    expect(dto).toEqual({
      gameId: 'hexa-lines',
      bestScore: null,
      levels: {},
      updatedAt: '2026-12-01T12:00:00.000Z',
    });
  });

  it('should_sync_monotonically_and_list_all_played_variants_for_user', async () => {
    const repo = new InMemoryProgressRepository();
    const syncUseCase = new SyncProgressUseCase(repo, FIXED_CLOCK);
    const listUseCase = new ListProgressUseCase(repo);

    await syncUseCase.execute({
      userId: 'user-1',
      gameId: 'hexa-lines',
      bestScore: 550,
      levels: {},
    });
    const merged = await syncUseCase.execute({
      userId: 'user-1',
      gameId: 'hexa-lines',
      bestScore: 300,
      levels: {},
    });
    const listed = await listUseCase.execute('user-1');

    expect(merged.bestScore).toBe(550);
    expect(listed).toHaveLength(1);
    expect(listed[0].gameId).toBe('hexa-lines');
    expect(listed[0].bestScore).toBe(550);
  });
});
