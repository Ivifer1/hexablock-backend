import { Schema } from 'mongoose';
import type { LevelDocument } from '../level.schema.js';

export const MATCH_MODEL = 'Match';
export const MATCH_COLLECTION = 'matches';
export interface PlayerDocument {
  userId: string;
  ready: boolean;
  sequence: number;
  score: number;
  finished: boolean;
  abandoned: boolean;
}

export interface MatchDocument {
  _id: string;
  friendshipId: string;
  level: LevelDocument;
  seed: number;
  players: [PlayerDocument, PlayerDocument];
  startsAt: Date | null;
  revision: number;
  closed: boolean;
}
const playerSchema = new Schema<PlayerDocument>(
  {
    userId: { type: String, required: true },
    ready: { type: Boolean, required: true },
    sequence: { type: Number, required: true },
    score: { type: Number, required: true },
    finished: { type: Boolean, required: true },
    abandoned: { type: Boolean, required: true },
  },
  { _id: false },
);
export const MatchSchema = new Schema<MatchDocument>(
  {
    _id: { type: String, required: true },
    friendshipId: { type: String, required: true },
    level: { type: Schema.Types.Mixed, required: true },
    seed: { type: Number, required: true },
    players: { type: [playerSchema], required: true },
    startsAt: { type: Date, default: null },
    revision: { type: Number, required: true },
    closed: { type: Boolean, required: true },
  },
  { collection: MATCH_COLLECTION, versionKey: false },
);
MatchSchema.index({ 'players.userId': 1, closed: 1 });
