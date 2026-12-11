import { describe, expect, it } from 'vitest';
import { DomainError } from '../../src/domain/shared/domain-error.js';
import { ErrorCode } from '../../src/domain/shared/error-code.js';
import { Username } from '../../src/domain/user/username.js';
import { FriendsTestAPI } from '../support/friends-test-api.js';

describe('UC-012 Friends management use cases', () => {
  it('should_create_pending_invitation_when_target_user_exists', async () => {
    // Arrange
    const api = new FriendsTestAPI();
    const sebas = await api.registerPlayer('sebas');
    const ivifer = await api.registerPlayer('ivifer');

    // Act
    const invitation = await api.sendInvitation.execute({
      requesterId: sebas.id,
      targetUsername: ivifer.username,
    });

    // Assert
    expect(invitation.status).toBe('pending');
    expect(invitation.username.toString()).toBe('ivifer');
  });

  it('should_reject_invitation_when_user_invites_themselves', async () => {
    // Arrange
    const api = new FriendsTestAPI();
    const sebas = await api.registerPlayer('sebas');

    // Act & Assert
    await expect(
      api.sendInvitation.execute({
        requesterId: sebas.id,
        targetUsername: sebas.username,
      }),
    ).rejects.toThrowError(
      expect.objectContaining({
        name: DomainError.name,
        code: ErrorCode.SelfFriendshipNotAllowed,
      }),
    );
  });

  it('should_reject_invitation_when_target_username_does_not_exist', async () => {
    // Arrange
    const api = new FriendsTestAPI();
    const sebas = await api.registerPlayer('sebas');

    // Act & Assert
    await expect(
      api.sendInvitation.execute({
        requesterId: sebas.id,
        targetUsername: Username.of('ghost_player'),
      }),
    ).rejects.toThrowError(
      expect.objectContaining({
        code: ErrorCode.UserNotFound,
      }),
    );
  });

  it('should_reject_invitation_when_friendship_already_exists', async () => {
    // Arrange
    const api = new FriendsTestAPI();
    const sebas = await api.registerPlayer('sebas');
    const ivifer = await api.registerPlayer('ivifer');
    await api.sendInvitation.execute({
      requesterId: sebas.id,
      targetUsername: ivifer.username,
    });

    // Act & Assert
    await expect(
      api.sendInvitation.execute({
        requesterId: ivifer.id,
        targetUsername: sebas.username,
      }),
    ).rejects.toThrowError(
      expect.objectContaining({
        code: ErrorCode.FriendshipAlreadyExists,
      }),
    );
  });

  it('should_accept_invitation_when_addressee_responds', async () => {
    // Arrange
    const api = new FriendsTestAPI();
    const sebas = await api.registerPlayer('sebas');
    const ivifer = await api.registerPlayer('ivifer');
    const invitation = await api.sendInvitation.execute({
      requesterId: sebas.id,
      targetUsername: ivifer.username,
    });

    // Act
    const accepted = await api.respondInvitation.execute({
      actorId: ivifer.id,
      friendshipId: invitation.friendshipId,
      decision: 'accept',
    });

    // Assert
    expect(accepted?.status).toBe('accepted');
    const list = await api.listFriends.execute({ userId: sebas.id });
    expect(list.friends).toHaveLength(1);
    expect(list.friends[0]?.username.toString()).toBe('ivifer');
  });

  it('should_reject_accept_when_requester_tries_to_accept_own_invitation', async () => {
    // Arrange
    const api = new FriendsTestAPI();
    const sebas = await api.registerPlayer('sebas');
    const ivifer = await api.registerPlayer('ivifer');
    const invitation = await api.sendInvitation.execute({
      requesterId: sebas.id,
      targetUsername: ivifer.username,
    });

    // Act & Assert
    await expect(
      api.respondInvitation.execute({
        actorId: sebas.id,
        friendshipId: invitation.friendshipId,
        decision: 'accept',
      }),
    ).rejects.toThrowError(
      expect.objectContaining({
        code: ErrorCode.FriendshipActionForbidden,
      }),
    );
  });

  it('should_decline_invitation_when_addressee_declines', async () => {
    // Arrange
    const api = new FriendsTestAPI();
    const sebas = await api.registerPlayer('sebas');
    const ivifer = await api.registerPlayer('ivifer');
    const invitation = await api.sendInvitation.execute({
      requesterId: sebas.id,
      targetUsername: ivifer.username,
    });

    // Act
    await api.respondInvitation.execute({
      actorId: ivifer.id,
      friendshipId: invitation.friendshipId,
      decision: 'decline',
    });

    // Assert
    const list = await api.listFriends.execute({ userId: ivifer.id });
    expect(list.friends).toHaveLength(0);
    expect(list.incomingRequests).toHaveLength(0);
  });

  it('should_remove_friendship_when_participant_deletes_it', async () => {
    // Arrange
    const api = new FriendsTestAPI();
    const sebas = await api.registerPlayer('sebas');
    const ivifer = await api.registerPlayer('ivifer');
    const invitation = await api.sendInvitation.execute({
      requesterId: sebas.id,
      targetUsername: ivifer.username,
    });
    await api.respondInvitation.execute({
      actorId: ivifer.id,
      friendshipId: invitation.friendshipId,
      decision: 'accept',
    });

    // Act
    await api.removeFriend.execute({
      actorId: sebas.id,
      friendshipId: invitation.friendshipId,
    });

    // Assert
    const list = await api.listFriends.execute({ userId: ivifer.id });
    expect(list.friends).toHaveLength(0);
  });

  it('should_list_accepted_incoming_and_outgoing_relationships_when_requested', async () => {
    // Arrange
    const api = new FriendsTestAPI();
    const sebas = await api.registerPlayer('sebas');
    const ivifer = await api.registerPlayer('ivifer');
    const mateo = await api.registerPlayer('mateo');
    const ana = await api.registerPlayer('ana');

    const acceptedInvite = await api.sendInvitation.execute({
      requesterId: sebas.id,
      targetUsername: ivifer.username,
    });
    await api.respondInvitation.execute({
      actorId: ivifer.id,
      friendshipId: acceptedInvite.friendshipId,
      decision: 'accept',
    });
    await api.sendInvitation.execute({
      requesterId: mateo.id,
      targetUsername: sebas.username,
    });
    await api.sendInvitation.execute({
      requesterId: sebas.id,
      targetUsername: ana.username,
    });

    // Act
    const overview = await api.listFriends.execute({ userId: sebas.id });

    // Assert
    expect(overview.friends.map((f) => f.username.toString())).toEqual([
      'ivifer',
    ]);
    expect(overview.incomingRequests.map((f) => f.username.toString())).toEqual(
      ['mateo'],
    );
    expect(overview.outgoingRequests.map((f) => f.username.toString())).toEqual(
      ['ana'],
    );
  });
});
