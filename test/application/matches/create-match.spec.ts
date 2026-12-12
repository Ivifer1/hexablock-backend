import { describe, it } from 'vitest';
import { AdmissionTestAPI } from '../../support/matches/admission.test-api.js';
describe('Online match admission', () => {
  it('should_wait_for_both_players_when_accepted_friends_create_a_match', async () => {
    const api = await new AdmissionTestAPI().givenFriendship(true);

    await api.whenInviting();

    api.thenWaitingForBoth();
  });

  it('should_reject_creation_when_friendship_is_pending', async () => {
    const api = await new AdmissionTestAPI().givenFriendship(false);

    await api.whenInviting();

    await api.thenRejected('friendship');
  });

  it('should_reject_creation_when_caller_is_unrelated', async () => {
    const api = await new AdmissionTestAPI()
      .givenOutsider()
      .givenFriendship(true);

    await api.whenInviting();

    await api.thenRejected('friendship');
  });

  it('should_reject_creation_when_game_is_not_eligible', async () => {
    const api = await new AdmissionTestAPI()
      .givenUnsupportedGame()
      .givenFriendship(true);

    await api.whenInviting();

    await api.thenRejected('level');
  });
});
