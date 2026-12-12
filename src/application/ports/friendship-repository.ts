import type { Friendship } from '../../domain/friendship/friendship.js';
import type { FriendshipId } from '../../domain/friendship/friendship-id.js';
import type { Optional } from '../../domain/shared/optional.js';
import type { UserId } from '../../domain/user/user-id.js';

export interface IFriendshipRepository {
  nextId(): FriendshipId;
  findById(id: FriendshipId): Promise<Optional<Friendship>>;
  findBetweenUsers(a: UserId, b: UserId): Promise<Optional<Friendship>>;
  findByUser(userId: UserId): Promise<readonly Friendship[]>;
  findAcceptedFriendIds(userId: UserId): Promise<readonly UserId[]>;
  save(friendship: Friendship): Promise<void>;
  deleteById(id: FriendshipId): Promise<void>;
}
