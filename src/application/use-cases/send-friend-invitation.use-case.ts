import { Friendship } from '../../domain/friendship/friendship.js';
import type { FriendshipId } from '../../domain/friendship/friendship-id.js';
import type { FriendshipStatus } from '../../domain/friendship/friendship.js';
import { DomainError } from '../../domain/shared/domain-error.js';
import { ErrorCode } from '../../domain/shared/error-code.js';
import type { UserId } from '../../domain/user/user-id.js';
import type { Username } from '../../domain/user/username.js';
import type { IClock } from '../ports/clock.js';
import type { IFriendshipRepository } from '../ports/friendship-repository.js';
import type { IUserRepository } from '../ports/user-repository.js';
import type { IUseCase } from '../use-case.js';

export interface FriendSummary {
  readonly friendshipId: FriendshipId;
  readonly username: Username;
  readonly status: FriendshipStatus;
  readonly createdAt: Date;
  readonly acceptedAt: Date | null;
}

export interface SendFriendInvitationInput {
  readonly requesterId: UserId;
  readonly targetUsername: Username;
}

export class SendFriendInvitationUseCase
  implements IUseCase<SendFriendInvitationInput, FriendSummary>
{
  constructor(
    private readonly users: Pick<IUserRepository, 'findByUsername'>,
    private readonly friendships: IFriendshipRepository,
    private readonly clock: IClock,
  ) {}

  async execute(input: SendFriendInvitationInput): Promise<FriendSummary> {
    const targetOption = await this.users.findByUsername(input.targetUsername);
    if (!targetOption.isPresent()) {
      throw new DomainError(ErrorCode.UserNotFound);
    }
    const target = targetOption.get();
    if (target.id.equals(input.requesterId)) {
      throw new DomainError(ErrorCode.SelfFriendshipNotAllowed);
    }
    const existing = await this.friendships.findBetweenUsers(
      input.requesterId,
      target.id,
    );
    if (existing.isPresent()) {
      throw new DomainError(ErrorCode.FriendshipAlreadyExists);
    }
    const friendship = Friendship.request({
      id: this.friendships.nextId(),
      requesterId: input.requesterId,
      addresseeId: target.id,
      now: this.clock.now(),
    });
    await this.friendships.save(friendship);
    return {
      friendshipId: friendship.id,
      username: target.username,
      status: friendship.status,
      createdAt: friendship.createdAt,
      acceptedAt: friendship.acceptedAt,
    };
  }
}
