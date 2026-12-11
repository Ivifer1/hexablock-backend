import { randomUUID } from 'node:crypto';
import type { mongo } from 'mongoose';
import type { IFriendshipRepository } from '../../../application/ports/friendship-repository.js';
import type { Friendship } from '../../../domain/friendship/friendship.js';
import { FriendshipId } from '../../../domain/friendship/friendship-id.js';
import { DomainError } from '../../../domain/shared/domain-error.js';
import { ErrorCode } from '../../../domain/shared/error-code.js';
import { Optional } from '../../../domain/shared/optional.js';
import type { UserId } from '../../../domain/user/user-id.js';
import {
  buildFriendshipPairKey,
  FriendshipMapper,
} from './friendship.mapper.js';
import type { FriendshipDocument } from './friendship.schema.js';

export class MongoFriendshipRepository implements IFriendshipRepository {
  constructor(
    private readonly collection: mongo.Collection<FriendshipDocument>,
  ) {}

  nextId(): FriendshipId {
    return FriendshipId.of(randomUUID());
  }

  async findById(id: FriendshipId): Promise<Optional<Friendship>> {
    const doc = await this.collection.findOne({ _id: id.toString() });
    return doc ? Optional.of(FriendshipMapper.toDomain(doc)) : Optional.empty();
  }

  async findBetweenUsers(a: UserId, b: UserId): Promise<Optional<Friendship>> {
    const doc = await this.collection.findOne({
      pairKey: buildFriendshipPairKey(a, b),
    });
    return doc ? Optional.of(FriendshipMapper.toDomain(doc)) : Optional.empty();
  }

  async findByUser(userId: UserId): Promise<readonly Friendship[]> {
    const rawId = userId.toString();
    const docs = await this.collection
      .find({ $or: [{ requesterId: rawId }, { addresseeId: rawId }] })
      .sort({ createdAt: -1 })
      .toArray();
    return docs.map((doc) => FriendshipMapper.toDomain(doc));
  }

  async findAcceptedFriendIds(userId: UserId): Promise<readonly UserId[]> {
    const rawId = userId.toString();
    const docs = await this.collection
      .find({
        status: 'accepted',
        $or: [{ requesterId: rawId }, { addresseeId: rawId }],
      })
      .toArray();
    return docs.map((doc) => FriendshipMapper.toDomain(doc).otherUserId(userId));
  }

  async save(friendship: Friendship): Promise<void> {
    const doc = FriendshipMapper.toDocument(friendship);
    try {
      await this.collection.replaceOne({ _id: doc._id }, doc, { upsert: true });
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new DomainError(ErrorCode.FriendshipAlreadyExists);
      }
      throw error;
    }
  }

  async deleteById(id: FriendshipId): Promise<void> {
    await this.collection.deleteOne({ _id: id.toString() });
  }
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code: unknown }).code === 11000
  );
}
