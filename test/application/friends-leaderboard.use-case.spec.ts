import { describe, expect, it } from 'vitest';
import { LeaderboardAudienceError } from '../../src/application/leaderboard/leaderboard-audience.js';
import { FriendsTestAPI } from '../support/friends-test-api.js';

describe('UC-013 Friends leaderboard audience strategy', () => {
  it('should_return_only_self_and_accepted_friends_when_audience_is_friends', async () => {
    // Arrange
    const api = new FriendsTestAPI();
    const sebas = await api.registerPlayer('sebas');
    const ivifer = await api.registerPlayer('ivifer');
    const stranger = await api.registerPlayer('stranger');

    const invite = await api.sendInvitation.execute({
      requesterId: sebas.id,
      targetUsername: ivifer.username,
    });
    await api.respondInvitation.execute({
      actorId: ivifer.id,
      friendshipId: invite.friendshipId,
      decision: 'accept',
    });

    api.seedScore(stranger, 'hexa-lines', 99000);
    api.seedScore(ivifer, 'hexa-lines', 15000);
    api.seedScore(sebas, 'hexa-lines', 12000);

    const leaderboard = api.createLeaderboardUseCase();

    // Act
    const result = await leaderboard.execute(
      api.queryInput('hexa-lines', {
        audience: 'friends',
        requesterId: sebas.id,
      }),
    );

    // Assert
    expect(result.entries.map((e) => e.username.toString())).toEqual([
      'ivifer',
      'sebas',
    ]);
    expect(result.entries.map((e) => e.rank.toNumber())).toEqual([1, 2]);
  });

  it('should_exclude_pending_invitations_when_audience_is_friends', async () => {
    // Arrange
    const api = new FriendsTestAPI();
    const sebas = await api.registerPlayer('sebas');
    const pendingFriend = await api.registerPlayer('pending_user');

    await api.sendInvitation.execute({
      requesterId: sebas.id,
      targetUsername: pendingFriend.username,
    });
    api.seedScore(pendingFriend, 'hexa-merge', 50000);
    api.seedScore(sebas, 'hexa-merge', 4000);

    const leaderboard = api.createLeaderboardUseCase();

    // Act
    const result = await leaderboard.execute(
      api.queryInput('hexa-merge', {
        audience: 'friends',
        requesterId: sebas.id,
      }),
    );

    // Assert
    expect(result.entries.map((e) => e.username.toString())).toEqual(['sebas']);
  });

  it('should_return_all_players_when_audience_is_global', async () => {
    // Arrange
    const api = new FriendsTestAPI();
    const sebas = await api.registerPlayer('sebas');
    const stranger = await api.registerPlayer('stranger');
    api.seedScore(stranger, 'hexa-lines', 30000);
    api.seedScore(sebas, 'hexa-lines', 10000);

    const leaderboard = api.createLeaderboardUseCase();

    // Act
    const result = await leaderboard.execute(
      api.queryInput('hexa-lines', {
        audience: 'global',
        requesterId: sebas.id,
      }),
    );

    // Assert
    expect(result.entries.map((e) => e.username.toString())).toEqual([
      'stranger',
      'sebas',
    ]);
  });

  it('should_reject_request_when_audience_is_unknown', async () => {
    // Arrange
    const api = new FriendsTestAPI();
    const sebas = await api.registerPlayer('sebas');
    const leaderboard = api.createLeaderboardUseCase();

    // Act & Assert
    await expect(
      leaderboard.execute(
        api.queryInput('hexa-lines', {
          audience: 'guild',
          requesterId: sebas.id,
        }),
      ),
    ).rejects.toThrowError(LeaderboardAudienceError);
  });

  it('should_support_newly_registered_game_mode_without_changing_use_cases_when_audience_is_friends', async () => {
    // Arrange
    const api = new FriendsTestAPI();
    const sebas = await api.registerPlayer('sebas');
    const ivifer = await api.registerPlayer('ivifer');
    const invite = await api.sendInvitation.execute({
      requesterId: sebas.id,
      targetUsername: ivifer.username,
    });
    await api.respondInvitation.execute({
      actorId: ivifer.id,
      friendshipId: invite.friendshipId,
      decision: 'accept',
    });
    api.seedScore(sebas, 'hexa-blitz', 8800);
    api.seedScore(ivifer, 'hexa-blitz', 9200);

    const leaderboard = api.createLeaderboardUseCase(['hexa-blitz']);

    // Act
    const result = await leaderboard.execute(
      api.queryInput('hexa-blitz', {
        audience: 'friends',
        requesterId: sebas.id,
      }),
    );

    // Assert
    expect(result.entries.map((e) => e.username.toString())).toEqual([
      'ivifer',
      'sebas',
    ]);
  });
});
