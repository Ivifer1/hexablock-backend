import { GameCatalog } from '../../src/application/game-catalog.js';
import {
  FriendsAudiencePolicy,
  GlobalAudiencePolicy,
  LeaderboardAudienceRegistry,
} from '../../src/application/leaderboard/leaderboard-audience.js';
import type {
  IFriendshipRepository,
} from '../../src/application/ports/friendship-repository.js';
import type {
  ILeaderboardQuery,
  LeaderboardCandidate,
} from '../../src/application/ports/leaderboard-query.js';
import { BestScoreProgressModel } from '../../src/application/progress/progress-model.js';
import { GetLeaderboardUseCase } from '../../src/application/use-cases/get-leaderboard.use-case.js';
import { ListFriendsUseCase } from '../../src/application/use-cases/list-friends.use-case.js';
import { QueryLeaderboardUseCase } from '../../src/application/use-cases/query-leaderboard.use-case.js';
import { RemoveFriendUseCase } from '../../src/application/use-cases/remove-friend.use-case.js';
import { RespondFriendInvitationUseCase } from '../../src/application/use-cases/respond-friend-invitation.use-case.js';
import { SendFriendInvitationUseCase } from '../../src/application/use-cases/send-friend-invitation.use-case.js';
import { Friendship } from '../../src/domain/friendship/friendship.js';
import { FriendshipId } from '../../src/domain/friendship/friendship-id.js';
import { GameId } from '../../src/domain/game/game-id.js';
import type { LevelId } from '../../src/domain/level/level-id.js';
import { AchievedAt } from '../../src/domain/score/achieved-at.js';
import type { RankingScope } from '../../src/domain/score/ranking-scope.js';
import { Score } from '../../src/domain/score/score.js';
import { Count } from '../../src/domain/shared/count.js';
import { Optional } from '../../src/domain/shared/optional.js';
import { PasswordHash } from '../../src/domain/user/password-hash.js';
import { User } from '../../src/domain/user/user.js';
import type { UserId } from '../../src/domain/user/user-id.js';
import { Username } from '../../src/domain/user/username.js';
import { FixedClock, InMemoryUserRepository } from './fakes.js';

export class InMemoryFriendshipRepository implements IFriendshipRepository {
  private readonly items = new Map<string, Friendship>();
  private counter = 0;

  nextId(): FriendshipId {
    this.counter += 1;
    return FriendshipId.of(`friendship-${this.counter}`);
  }

  async findById(id: FriendshipId): Promise<Optional<Friendship>> {
    const found = this.items.get(id.toString());
    return found ? Optional.of(found) : Optional.empty();
  }

  async findBetweenUsers(a: UserId, b: UserId): Promise<Optional<Friendship>> {
    for (const item of this.items.values()) {
      if (item.involves(a) && item.involves(b)) {
        return Optional.of(item);
      }
    }
    return Optional.empty();
  }

  async findByUser(userId: UserId): Promise<readonly Friendship[]> {
    return [...this.items.values()].filter((item) => item.involves(userId));
  }

  async findAcceptedFriendIds(userId: UserId): Promise<readonly UserId[]> {
    return [...this.items.values()]
      .filter((item) => item.status === 'accepted' && item.involves(userId))
      .map((item) => item.otherUserId(userId));
  }

  async save(friendship: Friendship): Promise<void> {
    this.items.set(friendship.id.toString(), friendship);
  }

  async deleteById(id: FriendshipId): Promise<void> {
    this.items.delete(id.toString());
  }
}

interface StoredScore {
  readonly userId: UserId;
  readonly username: Username;
  readonly gameId: string;
  readonly levelId: string | null;
  readonly score: number;
  readonly achievedAt: Date;
}

class InMemoryLeaderboardQuery implements ILeaderboardQuery {
  private readonly rows: StoredScore[] = [];

  seed(entry: StoredScore): void {
    this.rows.push(entry);
  }

  async read(
    scope: RankingScope,
    limit: Count,
    participantIds?: readonly UserId[],
  ): Promise<readonly LeaderboardCandidate[]> {
    const allowed = participantIds
      ? new Set(participantIds.map((id) => id.toString()))
      : null;
    const expectedLevel = scope.levelId.isPresent()
      ? scope.levelId.get().toString()
      : null;
    return this.rows
      .filter(
        (row) =>
          row.gameId === scope.gameId.toString() &&
          row.levelId === expectedLevel &&
          (allowed === null || allowed.has(row.userId.toString())),
      )
      .sort(
        (a, b) =>
          b.score - a.score ||
          a.achievedAt.getTime() - b.achievedAt.getTime(),
      )
      .slice(0, limit.toNumber())
      .map((row) => ({
        username: row.username,
        score: Score.of(row.score),
        achievedAt: AchievedAt.of(row.achievedAt),
      }));
  }
}

export class FriendsTestAPI {
  readonly users = new InMemoryUserRepository();
  readonly friendships = new InMemoryFriendshipRepository();
  readonly clock = new FixedClock(new Date('2026-12-10T12:00:00.000Z'));
  readonly leaderboardQuery = new InMemoryLeaderboardQuery();

  readonly sendInvitation = new SendFriendInvitationUseCase(
    this.users,
    this.friendships,
    this.clock,
  );
  readonly respondInvitation = new RespondFriendInvitationUseCase(
    this.friendships,
    this.clock,
  );
  readonly listFriends = new ListFriendsUseCase(this.friendships, this.users);
  readonly removeFriend = new RemoveFriendUseCase(this.friendships);

  createLeaderboardUseCase(extraGames: readonly string[] = []) {
    const scoreModel = new BestScoreProgressModel();
    const registrations = ['hexa-lines', 'hexa-merge', 'hexa-relic', ...extraGames].map(
      (id) => ({
        game: GameId.of(id),
        model: scoreModel,
        ranking: 'game' as const,
      }),
    );
    const catalog = new GameCatalog(registrations);
    const audienceRegistry = new LeaderboardAudienceRegistry([
      ['global', new GlobalAudiencePolicy()],
      ['friends', new FriendsAudiencePolicy(this.friendships)],
    ]);
    return new QueryLeaderboardUseCase(
      catalog,
      { findById: async () => Optional.empty() },
      new GetLeaderboardUseCase(this.leaderboardQuery),
      audienceRegistry,
    );
  }

  async registerPlayer(name: string): Promise<User> {
    const user = User.create(
      this.users.nextId(),
      Username.of(name),
      PasswordHash.of('hashed-password-placeholder-value'),
      this.clock.now(),
    );
    await this.users.save(user);
    return user;
  }

  seedScore(
    user: User,
    gameId: string,
    score: number,
    achievedAt = new Date('2026-12-10T12:00:00.000Z'),
  ): void {
    this.leaderboardQuery.seed({
      userId: user.id,
      username: user.username,
      gameId,
      levelId: null,
      score,
      achievedAt,
    });
  }

  queryInput(
    gameId: string,
    options: { audience?: string; requesterId?: UserId; limit?: number } = {},
  ) {
    return {
      gameId: GameId.of(gameId),
      levelId: Optional.empty<LevelId>(),
      limit: Count.of(options.limit ?? 10),
      audience: options.audience ?? 'global',
      requesterId: options.requesterId,
    };
  }
}
