import { GameId } from '../game/game-id.js';
import { DomainError } from '../shared/domain-error.js';
import { ErrorCode } from '../shared/error-code.js';
import { UserId } from '../user/user-id.js';

export interface LevelProgressEntry {
  readonly completed: boolean;
  readonly stars: number;
  readonly bestScore: number;
}

export interface ProgressSnapshot {
  readonly userId: UserId;
  readonly gameId: GameId;
  readonly bestScore: number | null;
  readonly levels: Readonly<Record<string, LevelProgressEntry>>;
  readonly updatedAt: Date;
}

export interface IncomingProgressUpdate {
  readonly bestScore: number | null;
  readonly levels: Readonly<Record<string, LevelProgressEntry>>;
}

function assertValidScore(score: number): number {
  if (!Number.isInteger(score) || score < 0) {
    throw new DomainError(ErrorCode.InvalidCount);
  }
  return score;
}

function assertValidStars(stars: number): number {
  if (!Number.isInteger(stars) || stars < 0 || stars > 3) {
    throw new DomainError(ErrorCode.InvalidCount);
  }
  return stars;
}

function cloneLevels(
  levels: Readonly<Record<string, LevelProgressEntry>>,
): Readonly<Record<string, LevelProgressEntry>> {
  const copy: Record<string, LevelProgressEntry> = {};
  for (const [levelId, entry] of Object.entries(levels)) {
    copy[levelId] = Object.freeze({
      completed: Boolean(entry.completed),
      stars: assertValidStars(entry.stars),
      bestScore: assertValidScore(entry.bestScore),
    });
  }
  return Object.freeze(copy);
}

function mergeBestScore(current: number | null, incoming: number | null): number | null {
  if (incoming === null) {
    return current;
  }
  const validIncoming = assertValidScore(incoming);
  if (current === null) {
    return validIncoming;
  }
  return Math.max(current, validIncoming);
}

/**
 * Per-user, per-game progress entity supporting monotonic offline-safe merges.
 */
export class GameProgress {
  readonly userId: UserId;
  readonly gameId: GameId;
  readonly bestScore: number | null;
  readonly levels: Readonly<Record<string, LevelProgressEntry>>;
  readonly updatedAt: Date;

  private constructor(snapshot: ProgressSnapshot) {
    this.userId = snapshot.userId;
    this.gameId = snapshot.gameId;
    this.bestScore =
      snapshot.bestScore === null ? null : assertValidScore(snapshot.bestScore);
    this.levels = cloneLevels(snapshot.levels);
    this.updatedAt = new Date(snapshot.updatedAt.getTime());
    Object.freeze(this);
  }

  static empty(userId: UserId, gameId: GameId, now: Date): GameProgress {
    return new GameProgress({
      userId,
      gameId,
      bestScore: null,
      levels: {},
      updatedAt: now,
    });
  }

  static restore(snapshot: ProgressSnapshot): GameProgress {
    return new GameProgress(snapshot);
  }

  /**
   * Monotonic merge (API contract): never regresses bestScore, completed, or stars,
   * and preserves stored levels omitted from the incoming payload.
   */
  merge(incoming: IncomingProgressUpdate, now: Date): GameProgress {
    const mergedBestScore = mergeBestScore(this.bestScore, incoming.bestScore);
    const mergedLevels: Record<string, LevelProgressEntry> = { ...this.levels };

    for (const [levelId, next] of Object.entries(incoming.levels)) {
      const validStars = assertValidStars(next.stars);
      const validBestScore = assertValidScore(next.bestScore);
      const prev = mergedLevels[levelId];
      mergedLevels[levelId] = Object.freeze({
        completed: (prev?.completed ?? false) || next.completed,
        stars: Math.max(prev?.stars ?? 0, validStars),
        bestScore: Math.max(prev?.bestScore ?? 0, validBestScore),
      });
    }

    return new GameProgress({
      userId: this.userId,
      gameId: this.gameId,
      bestScore: mergedBestScore,
      levels: mergedLevels,
      updatedAt: now,
    });
  }
}
