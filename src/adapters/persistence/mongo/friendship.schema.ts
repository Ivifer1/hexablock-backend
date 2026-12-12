import { Schema } from 'mongoose';

export const FRIENDSHIP_MODEL = 'Friendship';
export const FRIENDSHIP_COLLECTION = 'friendships';

export interface FriendshipDocument {
  readonly _id: string;
  readonly pairKey: string;
  readonly requesterId: string;
  readonly addresseeId: string;
  readonly status: 'pending' | 'accepted';
  readonly createdAt: Date;
  readonly acceptedAt: Date | null;
}

export const FriendshipSchema = new Schema<FriendshipDocument>(
  {
    _id: { type: String, required: true },
    pairKey: { type: String, required: true },
    requesterId: { type: String, required: true },
    addresseeId: { type: String, required: true },
    status: { type: String, enum: ['pending', 'accepted'], required: true },
    createdAt: { type: Date, required: true },
    acceptedAt: { type: Date, default: null },
  },
  {
    collection: FRIENDSHIP_COLLECTION,
    versionKey: false,
  },
);

FriendshipSchema.index({ pairKey: 1 }, { unique: true });
FriendshipSchema.index({ requesterId: 1, status: 1 });
FriendshipSchema.index({ addresseeId: 1, status: 1 });
