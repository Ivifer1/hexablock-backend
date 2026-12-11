import type { FriendshipId } from '../../domain/friendship/friendship-id.js';
import { DomainError } from '../../domain/shared/domain-error.js';
import { ErrorCode } from '../../domain/shared/error-code.js';
import type { UserId } from '../../domain/user/user-id.js';
import type { IFriendshipRepository } from '../ports/friendship-repository.js';

export class RemoveFriendUseCase {
  constructor(private readonly friendships: IFriendshipRepository) {}

  async execute(input: {
    readonly actorId: UserId;
    readonly friendshipId: FriendshipId;
  }): Promise<void> {
    const found = await this.friendships.findById(input.friendshipId);
    if (!found.isPresent()) {
      throw new DomainError(ErrorCode.FriendshipNotFound);
    }
    const friendship = found.get();
    if (!friendship.involves(input.actorId)) {
      throw new DomainError(ErrorCode.FriendshipActionForbidden);
    }
    await this.friendships.deleteById(friendship.id);
  }
}
