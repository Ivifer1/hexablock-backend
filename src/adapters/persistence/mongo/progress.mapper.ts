import { GameId } from '../../../domain/game/game-id.js';
import {
  GameProgress,
  type LevelProgressEntry,
} from '../../../domain/progress/progress.js';
import { UserId } from '../../../domain/user/user-id.js';
import type { ProgressDocument, StoredLevelProgress } from './progress.schema.js';

export function progressDocumentId(userId: UserId, gameId: GameId): string {
  return `${userId.toString()}::${gameId.toString()}`;
}

export class ProgressMapper {
  toDomain(doc: ProgressDocument): GameProgress {
    const levels: Record<string, LevelProgressEntry> = {};
    for (const [levelId, entry] of Object.entries(doc.levels ?? {})) {
      levels[levelId] = {
        completed: Boolean(entry.completed),
        stars: entry.stars,
        bestScore: entry.bestScore,
      };
    }

    return GameProgress.restore({
      userId: UserId.of(doc.userId),
      gameId: GameId.of(doc.gameId),
      bestScore: doc.bestScore ?? null,
      levels,
      updatedAt: new Date(doc.updatedAt),
    });
  }

  toDocument(progress: GameProgress): ProgressDocument {
    const levels: Record<string, StoredLevelProgress> = {};
    for (const [levelId, entry] of Object.entries(progress.levels)) {
      levels[levelId] = {
        completed: entry.completed,
        stars: entry.stars,
        bestScore: entry.bestScore,
      };
    }

    return {
      _id: progressDocumentId(progress.userId, progress.gameId),
      userId: progress.userId.toString(),
      gameId: progress.gameId.toString(),
      bestScore: progress.bestScore,
      levels,
      updatedAt: progress.updatedAt,
    };
  }
}
