import type { Friendship } from '../../domain/friendship/friendship.js';
import type { FriendshipId } from '../../domain/friendship/friendship-id.js';
import { DomainError } from '../../domain/shared/domain-error.js';
import { ErrorCode } from '../../domain/shared/error-code.js';
import type { UserId } from '../../domain/user/user-id.js';
import type { IClock } from '../ports/clock.js';
import type { IFriendshipRepository } from '../ports/friendship-repository.js';
import type { IUseCase } from '../use-case.js';

export type FriendInvitationDecision = 'accept' | 'decline';

export interface RespondFriendInvitationInput {
  readonly actorId: UserId;
  readonly friendshipId: FriendshipId;
  readonly decision: FriendInvitationDecision;
}

export class RespondFriendInvitationUseCase
  implements IUseCase<RespondFriendInvitationInput, Friendship | null>
{
  constructor(
    private readonly friendships: IFriendshipRepository,
    private readonly clock: IClock,
  ) {}

  async execute(input: RespondFriendInvitationInput): Promise<Friendship | null> {
    const found = await this.friendships.findById(input.friendshipId);
    if (!found.isPresent()) {
      throw new DomainError(ErrorCode.FriendshipNotFound);
    }
    const friendship = found.get();
    if (!friendship.isAddressee(input.actorId)) {
      throw new DomainError(ErrorCode.FriendshipActionForbidden);
    }
    if (input.decision === 'decline') {
      await this.friendships.deleteById(friendship.id);
      return null;
    }
    const accepted = friendship.accept(this.clock.now());
    await this.friendships.save(accepted);
    return accepted;
  }
}
