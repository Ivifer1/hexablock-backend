import type { GameId } from '../../domain/game/game-id.js';
import type { GameProgress } from '../../domain/progress/progress.js';
import type { Optional } from '../../domain/shared/optional.js';
import type { UserId } from '../../domain/user/user-id.js';

export interface IProgressRepository {
  listByUser(userId: UserId): Promise<readonly GameProgress[]>;
  findByUserAndGame(userId: UserId, gameId: GameId): Promise<Optional<GameProgress>>;
  save(progress: GameProgress): Promise<void>;
}
