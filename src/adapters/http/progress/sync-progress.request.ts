import type { LevelProgressEntry } from '../../../domain/progress/progress.js';
import type { FieldError } from '../error-response.js';
import { RequestValidationError } from '../request-validation.error.js';

const GAME_ID_PATTERN = /^[a-z0-9-]+$/;

export interface ParsedSyncProgressBody {
  readonly bestScore: number | null;
  readonly levels: Readonly<Record<string, LevelProgressEntry>>;
}

export function parseGameIdParam(raw: unknown): string {
  if (typeof raw !== 'string' || !GAME_ID_PATTERN.test(raw)) {
    throw new RequestValidationError([
      { field: 'gameId', message: 'must contain only lowercase letters, digits, and hyphens' },
    ]);
  }
  return raw;
}

function parseBestScore(raw: unknown, errors: FieldError[]): number | null {
  if (raw === undefined || raw === null) {
    return null;
  }
  if (typeof raw !== 'number' || !Number.isInteger(raw) || raw < 0) {
    errors.push({ field: 'bestScore', message: 'must be a non-negative integer or null' });
    return null;
  }
  return raw;
}

function parseLevels(
  raw: unknown,
  errors: FieldError[],
): Readonly<Record<string, LevelProgressEntry>> {
  if (raw === undefined) {
    return {};
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    errors.push({ field: 'levels', message: 'must be an object keyed by level id' });
    return {};
  }

  const parsed: Record<string, LevelProgressEntry> = {};
  for (const [levelId, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      errors.push({ field: `levels.${levelId}`, message: 'must be an object' });
      continue;
    }
    const entry = value as Record<string, unknown>;
    if (typeof entry.completed !== 'boolean') {
      errors.push({ field: `levels.${levelId}.completed`, message: 'must be a boolean' });
    }
    if (
      typeof entry.stars !== 'number' ||
      !Number.isInteger(entry.stars) ||
      entry.stars < 0 ||
      entry.stars > 3
    ) {
      errors.push({ field: `levels.${levelId}.stars`, message: 'must be an integer between 0 and 3' });
    }
    if (
      typeof entry.bestScore !== 'number' ||
      !Number.isInteger(entry.bestScore) ||
      entry.bestScore < 0
    ) {
      errors.push({ field: `levels.${levelId}.bestScore`, message: 'must be a non-negative integer' });
    }
    if (errors.length === 0) {
      parsed[levelId] = {
        completed: entry.completed as boolean,
        stars: entry.stars as number,
        bestScore: entry.bestScore as number,
      };
    }
  }
  return parsed;
}

export function parseSyncProgressBody(body: unknown): ParsedSyncProgressBody {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new RequestValidationError([{ field: 'body', message: 'must be a JSON object' }]);
  }

  const record = body as Record<string, unknown>;
  const errors: FieldError[] = [];
  const bestScore = parseBestScore(record.bestScore, errors);
  const levels = parseLevels(record.levels, errors);

  if (errors.length > 0) {
    throw new RequestValidationError(errors);
  }

  return { bestScore, levels };
}
