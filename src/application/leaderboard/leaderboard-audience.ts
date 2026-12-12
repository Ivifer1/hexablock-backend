import type { UserId } from '../../domain/user/user-id.js';
import type { IFriendshipRepository } from '../ports/friendship-repository.js';

export class LeaderboardAudienceError extends Error {}

// Strategy for scoping who is eligible to appear in a leaderboard query.
// Returning null means unrestricted (all players).
export interface ILeaderboardAudiencePolicy {
  resolveAllowedParticipants(
    requesterId?: UserId,
  ): Promise<readonly UserId[] | null>;
}

export class GlobalAudiencePolicy implements ILeaderboardAudiencePolicy {
  async resolveAllowedParticipants(): Promise<readonly UserId[] | null> {
    return null;
  }
}

export class FriendsAudiencePolicy implements ILeaderboardAudiencePolicy {
  constructor(private readonly friendships: IFriendshipRepository) {}

  async resolveAllowedParticipants(
    requesterId?: UserId,
  ): Promise<readonly UserId[] | null> {
    if (!requesterId) {
      throw new LeaderboardAudienceError(
        'An authenticated player is required for the friends leaderboard',
      );
    }
    const friends = await this.friendships.findAcceptedFriendIds(requesterId);
    return [requesterId, ...friends];
  }
}

export class LeaderboardAudienceRegistry {
  private readonly policies: ReadonlyMap<string, ILeaderboardAudiencePolicy>;

  constructor(entries: readonly (readonly [string, ILeaderboardAudiencePolicy])[]) {
    this.policies = new Map(entries);
  }

  policyFor(audience: string): ILeaderboardAudiencePolicy {
    const policy = this.policies.get(audience);
    if (!policy) {
      throw new LeaderboardAudienceError(
        `Unsupported leaderboard audience: ${audience}`,
      );
    }
    return policy;
  }

  has(audience: string): boolean {
    return this.policies.has(audience);
  }

  keys(): readonly string[] {
    return [...this.policies.keys()];
  }
}
