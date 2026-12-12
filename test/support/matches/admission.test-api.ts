import { expect } from 'vitest';
import { CreateMatch } from '../../../src/application/use-cases/matches/create-match.js';
import { MatchAccess } from '../../../src/application/use-cases/matches/match-access.js';
import { GameId } from '../../../src/domain/game/game-id.js';
import { MatchSeed } from '../../../src/domain/matches/match-values.js';
import { UserId } from '../../../src/domain/user/user-id.js';
import { Optional } from '../../../src/domain/shared/optional.js';
import { ErrorCode } from '../../../src/domain/shared/error-code.js';
import type { Match } from '../../../src/domain/matches/match.js';
import { InMemoryFriendshipRepository } from '../friends-test-api.js';
import { LevelOperationsMother } from '../level-operations/level-operations.mother.js';
import { MatchMother } from './match.mother.js';

export class AdmissionTestAPI {
  private readonly friends = new InMemoryFriendshipRepository();
  private readonly invitation = MatchMother.invitation();
  private level = LevelOperationsMother.sortLevel();
  private actor = UserId.of('ana');
  private error: unknown;
  private stored: Match[] = [];
  private accepted = false;
  async givenFriendship(accepted: boolean) {
    this.accepted = accepted;
    await this.friends.save(
      accepted
        ? this.invitation.accept(MatchMother.instant())
        : this.invitation,
    );
    return this;
  }

  givenOutsider() {
    this.actor = UserId.of('eva');
    return this;
  }

  givenUnsupportedGame() {
    this.level = LevelOperationsMother.firstFitLevel();
    return this;
  }

  async whenInviting() {
    const access = new MatchAccess(
      {
        findFor: async () => Optional.empty(),
        listOpen: async () => [],
        replace: async () => false,
        create: async (match) => {
          this.stored.push(match);
          return true;
        },
      },
      { now: () => MatchMother.instant() },
    );
    const create = new CreateMatch(
      access,
      this.friends,
      { findById: async () => Optional.of(this.level) },
      { next: () => MatchSeed.of(42) },
      [GameId.of('hexa-sort')],
    );
    try {
      await create.execute({
        actor: this.actor,
        id: MatchMother.id(),
        friendshipId: this.invitation.id,
        levelId: this.level.id,
      });
    } catch (error) {
      this.error = error;
    }
  }

  async thenRejected(reason: 'friendship' | 'level') {
    expect(this.error).toMatchObject({
      code:
        reason === 'friendship'
          ? ErrorCode.MatchForbidden
          : ErrorCode.LevelNotFound,
    });
    expect(this.stored).toEqual([]);
    const unchanged = (await this.friends.findById(this.invitation.id)).get();
    expect(unchanged.status).toBe(this.accepted ? 'accepted' : 'pending');
    expect(unchanged.acceptedAt).toEqual(
      this.accepted ? MatchMother.instant() : null,
    );
    expect(unchanged.otherUserId(UserId.of('ana')).toString()).toBe('luis');
  }

  thenWaitingForBoth() {
    expect(this.error).toBeUndefined();
    expect(this.stored).toHaveLength(1);
    const [match] = this.stored;
    expect(match.players.map((p) => [p.userId.toString(), p.ready])).toEqual([
      ['ana', false],
      ['luis', false],
    ]);
    expect(match.window.isPresent()).toBe(false);
    expect(match.challenge.seed.toNumber()).toBe(42);
  }
}
