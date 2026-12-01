import type {
  GameProgress,
  LevelProgressEntry,
} from '../../domain/progress/progress.js';

export interface LevelProgressDto {
  readonly completed: boolean;
  readonly stars: number;
  readonly bestScore: number;
}

export interface ProgressDto {
  readonly gameId: string;
  readonly bestScore: number | null;
  readonly levels: Readonly<Record<string, LevelProgressDto>>;
  readonly updatedAt: string;
}

export interface GetProgressInput {
  readonly userId: string;
  readonly gameId: string;
}

export interface SyncProgressInput {
  readonly userId: string;
  readonly gameId: string;
  readonly bestScore: number | null;
  readonly levels: Readonly<Record<string, LevelProgressEntry>>;
}

export function toProgressDto(progress: GameProgress): ProgressDto {
  return {
    gameId: progress.gameId.toString(),
    bestScore: progress.bestScore,
    levels: progress.levels,
    updatedAt: progress.updatedAt.toISOString(),
  };
}
