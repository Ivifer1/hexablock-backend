import { Schema } from 'mongoose';

export interface StoredLevelProgress {
  completed: boolean;
  stars: number;
  bestScore: number;
}

export interface ProgressDocument {
  _id: string;
  userId: string;
  gameId: string;
  bestScore: number | null;
  levels: Record<string, StoredLevelProgress>;
  updatedAt: Date;
}

export const PROGRESS_MODEL = 'Progress';

export const ProgressSchema = new Schema<ProgressDocument>(
  {
    _id: { type: String, required: true },
    userId: { type: String, required: true },
    gameId: { type: String, required: true },
    bestScore: { type: Number, default: null },
    levels: { type: Schema.Types.Mixed, required: true, default: {} },
    updatedAt: { type: Date, required: true },
  },
  { collection: 'progress', versionKey: false, minimize: false },
);

ProgressSchema.index({ userId: 1, gameId: 1 }, { unique: true });
