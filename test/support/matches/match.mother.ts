import { UserId } from '../../../src/domain/user/user-id.js';
import { Friendship } from '../../../src/domain/friendship/friendship.js';
import { FriendshipId } from '../../../src/domain/friendship/friendship-id.js';
import { Match } from '../../../src/domain/matches/match.js';
import {
  MatchId,
  MatchSeed,
} from '../../../src/domain/matches/match-values.js';
import { LevelOperationsMother } from '../level-operations/level-operations.mother.js';

export class MatchMother {
  static instant(milliseconds = 0) {
    return new Date(Date.UTC(2026, 11, 11, 12) + milliseconds);
  }

  static invitation() {
    return Friendship.request({
      id: FriendshipId.of('friends'),
      requesterId: UserId.of('ana'),
      addresseeId: UserId.of('luis'),
      now: this.instant(),
    });
  }

  static id() {
    return MatchId.of('ffeeddcc-1111-4333-b888-aabbccddeeff');
  }

  static waiting() {
    const friends = this.invitation();
    return Match.open(
      this.id(),
      friends.id,
      friends.requesterId,
      friends.addresseeId,
      { level: LevelOperationsMother.sortLevel(), seed: MatchSeed.of(42) },
    );
  }
}
