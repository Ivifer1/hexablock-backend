import type { UserId } from '../../domain/user/user-id.js';
import type { IFriendshipRepository } from '../ports/friendship-repository.js';
import type { IUserRepository } from '../ports/user-repository.js';
import type { IUseCase } from '../use-case.js';
import type { FriendSummary } from './send-friend-invitation.use-case.js';

export interface FriendsOverview {
  readonly friends: readonly FriendSummary[];
  readonly incomingRequests: readonly FriendSummary[];
  readonly outgoingRequests: readonly FriendSummary[];
}

export interface ListFriendsInput {
  readonly userId: UserId;
}

export class ListFriendsUseCase
  implements IUseCase<ListFriendsInput, FriendsOverview>
{
  constructor(
    private readonly friendships: IFriendshipRepository,
    private readonly users: Pick<IUserRepository, 'findById'>,
  ) {}

  async execute(input: ListFriendsInput): Promise<FriendsOverview> {
    const relations = await this.friendships.findByUser(input.userId);
    const friends: FriendSummary[] = [];
    const incomingRequests: FriendSummary[] = [];
    const outgoingRequests: FriendSummary[] = [];

    for (const relation of relations) {
      const otherId = relation.otherUserId(input.userId);
      const userOption = await this.users.findById(otherId);
      if (!userOption.isPresent()) {
        continue;
      }
      const summary: FriendSummary = {
        friendshipId: relation.id,
        username: userOption.get().username,
        status: relation.status,
        createdAt: relation.createdAt,
        acceptedAt: relation.acceptedAt,
      };
      if (relation.status === 'accepted') {
        friends.push(summary);
      } else if (relation.isAddressee(input.userId)) {
        incomingRequests.push(summary);
      } else {
        outgoingRequests.push(summary);
      }
    }

    return { friends, incomingRequests, outgoingRequests };
  }
}
