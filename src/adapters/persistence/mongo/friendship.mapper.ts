import { Friendship } from '../../../domain/friendship/friendship.js';
import { FriendshipId } from '../../../domain/friendship/friendship-id.js';
import { UserId } from '../../../domain/user/user-id.js';
import type { FriendshipDocument } from './friendship.schema.js';

export function buildFriendshipPairKey(a: UserId, b: UserId): string {
  const first = a.toString();
  const second = b.toString();
  return first < second ? `${first}::${second}` : `${second}::${first}`;
}

export class FriendshipMapper {
  static toDocument(friendship: Friendship): FriendshipDocument {
    return {
      _id: friendship.id.toString(),
      pairKey: buildFriendshipPairKey(
        friendship.requesterId,
        friendship.addresseeId,
      ),
      requesterId: friendship.requesterId.toString(),
      addresseeId: friendship.addresseeId.toString(),
      status: friendship.status,
      createdAt: friendship.createdAt,
      acceptedAt: friendship.acceptedAt,
    };
  }

  static toDomain(doc: FriendshipDocument): Friendship {
    return Friendship.reconstitute({
      id: FriendshipId.of(doc._id),
      requesterId: UserId.of(doc.requesterId),
      addresseeId: UserId.of(doc.addresseeId),
      status: doc.status,
      createdAt: new Date(doc.createdAt),
      acceptedAt: doc.acceptedAt ? new Date(doc.acceptedAt) : null,
    });
  }
}
