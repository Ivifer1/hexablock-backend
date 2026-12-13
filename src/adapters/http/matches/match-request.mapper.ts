import { FriendshipId } from '../../../domain/friendship/friendship-id.js';
import { LevelId } from '../../../domain/level/level-id.js';
import {
  BoardSnapshot,
  MatchId,
  ScoreSequence,
} from '../../../domain/matches/match-values.js';
import { Score } from '../../../domain/score/score.js';
import { DomainError } from '../../../domain/shared/domain-error.js';
import { Optional } from '../../../domain/shared/optional.js';
import { UserId } from '../../../domain/user/user-id.js';
import { wasRoundedJsonNumber } from '../json-numbers.js';
import { RequestValidationError } from '../request-validation.error.js';

function invalid(field: string): never {
  throw new RequestValidationError([{ field, message: 'Invalid value' }]);
}

function fields(body: unknown, keys: string[]): Record<string, unknown> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) invalid('body');
  for (const key of Object.keys(body)) if (!keys.includes(key)) invalid('body');
  return body as Record<string, unknown>;
}

function parse<T>(
  input: unknown,
  field: string,
  convert: (value: string) => T,
) {
  if (typeof input !== 'string') invalid(field);
  try {
    return convert(input);
  } catch (error) {
    if (error instanceof DomainError) invalid(field);
    throw error;
  }
}

function integer(body: Record<string, unknown>, key: string, minimum: number) {
  const value = body[key];
  if (
    typeof value !== 'number' ||
    !Number.isSafeInteger(value) ||
    value < minimum ||
    wasRoundedJsonNumber(body, key)
  )
    invalid(key);
  return value;
}

export function matchRequest(actor: string, id: unknown) {
  return {
    actor: UserId.of(actor),
    id: parse(id, 'matchId', (value) => MatchId.of(value)),
  };
}

export function invitation(actor: string, body: unknown) {
  const data = fields(body, ['matchId', 'friendshipId', 'levelId']);
  return {
    ...matchRequest(actor, data.matchId),
    friendshipId: parse(data.friendshipId, 'friendshipId', (value) =>
      FriendshipId.of(value),
    ),
    levelId: parse(data.levelId, 'levelId', (value) => LevelId.of(value)),
  };
}

function parseBoardSnapshot(raw: unknown): Optional<BoardSnapshot> {
  if (raw === undefined || raw === null) return Optional.empty();
  const data = fields(raw, ['cells']);
  if (!Array.isArray(data.cells)) invalid('board');
  const cells = data.cells.map((entry) => {
    const cell = fields(entry, ['key', 'tokens']);
    if (typeof cell.key !== 'string' || !Array.isArray(cell.tokens)) {
      invalid('board');
    }
    if (!cell.tokens.every((token) => typeof token === 'string')) {
      invalid('board');
    }
    return { key: cell.key, tokens: cell.tokens };
  });
  try {
    return Optional.of(BoardSnapshot.of(cells));
  } catch (error) {
    if (error instanceof DomainError) invalid('board');
    throw error;
  }
}

export function report(body: unknown) {
  const data = fields(body, ['sequence', 'score', 'finished', 'board']);
  if (typeof data.finished !== 'boolean') invalid('finished');
  return {
    sequence: ScoreSequence.of(integer(data, 'sequence', 1)),
    score: Score.of(integer(data, 'score', 0)),
    finished: data.finished,
    board: parseBoardSnapshot(data.board),
  };
}

export function emptyAction(body: unknown) {
  if (body !== undefined) fields(body, []);
}
