import type { SchemaObject } from '@nestjs/swagger';
import { schemaRef } from '../openapi.schemas.js';

const counter: SchemaObject = {
  type: 'integer',
  minimum: 0,
  maximum: Number.MAX_SAFE_INTEGER,
};
const flag: SchemaObject = { type: 'boolean' };
const time: SchemaObject = { type: 'string', format: 'date-time' };
const uuid: SchemaObject = { type: 'string', format: 'uuid' };
const identifier: SchemaObject = { type: 'string', minLength: 1 };
function object(
  properties: NonNullable<SchemaObject['properties']>,
): SchemaObject {
  return {
    type: 'object',
    additionalProperties: false,
    required: Object.keys(properties),
    properties,
  };
}

const boardCell = object({
  key: { type: 'string', minLength: 1, maxLength: 16 },
  tokens: {
    type: 'array',
    maxItems: 32,
    items: { type: 'string', minLength: 1, maxLength: 24 },
  },
});
const boardSnapshot = object({
  cells: { type: 'array', maxItems: 64, items: boardCell },
});

export const matchInvitation = object({
  matchId: uuid,
  friendshipId: identifier,
  levelId: { ...identifier, pattern: '^[a-z0-9-]+$' },
});
export const matchReport: SchemaObject = {
  type: 'object',
  additionalProperties: false,
  required: ['sequence', 'score', 'finished'],
  properties: {
    sequence: { ...counter, minimum: 1 },
    score: counter,
    finished: {
      ...flag,
      description:
        'True when no moves remain. Saves this score and immediately awards the match to the opponent.',
    },
    board: { ...boardSnapshot, nullable: true },
  },
};
const player = object({
  userId: identifier,
  ready: flag,
  score: counter,
  sequence: counter,
  finished: flag,
  abandoned: flag,
  board: { ...boardSnapshot, nullable: true },
});
export const matchSchema = object({
  id: uuid,
  revision: counter,
  serverNow: time,
  level: schemaRef('Level'),
  seed: { type: 'integer', minimum: 1, maximum: 2147483647 },
  startsAt: { ...time, nullable: true },
  deadlineAt: { ...time, nullable: true },
  status: {
    type: 'string',
    enum: ['waiting', 'countdown', 'playing', 'finished'],
  },
  players: { type: 'array', minItems: 2, maxItems: 2, items: player },
  winnerId: { ...identifier, nullable: true },
});
export const matchList = object({
  matches: { type: 'array', items: matchSchema },
});
