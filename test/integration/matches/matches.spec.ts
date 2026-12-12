import { describe, it, beforeAll, beforeEach, afterAll } from 'vitest';
import { MatchHttpTestAPI } from '../../support/matches/match-http.test-api.js';
describe('Online matches over authenticated HTTP and MongoDB', () => {
  const api = new MatchHttpTestAPI();
  beforeAll(() => api.start());
  beforeEach(() => api.resetRound());
  afterAll(() => api.stop());
  it('should_document_authenticated_routes_when_openapi_is_read', async () => {
    await api.whenSpecificationIsRead();
  });

  it('should_reject_rounded_scores_and_stars_when_using_existing_personal_endpoints', async () => {
    await api.whenOldScoreFieldsRound();
  });

  it('should_deny_access_when_session_is_missing', async () => {
    await api.whenGuestReads();
  });

  it('should_return_one_snapshot_when_creation_is_retried_concurrently', async () => {
    api.givenNewChallenge();
    await api.whenCreationIsRetried();
  });

  it('should_hide_match_when_caller_is_not_a_participant', async () => {
    await api.givenWaiting();
    await api.whenOutsiderTriesToParticipate();
  });

  it('should_not_schedule_when_friendship_is_removed_before_the_second_ready', async () => {
    await api.givenWaiting();
    await api.whenRemovedFriendReadies();
  });

  it('should_show_invitation_when_invitee_polls', async () => {
    await api.givenWaiting();
    await api.whenInvitationsAreRead();
  });

  it('should_keep_original_challenge_when_level_is_replaced', async () => {
    await api.givenWaiting();
    await api.whenLevelChanges();
  });

  it('should_schedule_one_start_and_keep_deadline_when_both_ready_concurrently_then_reconnect', async () => {
    await api.givenWaiting();
    await api.whenBothReady();
  });

  it('should_keep_both_scores_and_personal_records_when_the_leader_runs_out_of_moves', async () => {
    await api.givenPlaying();
    await api.givenBothPlayersScoreConcurrently();

    await api.whenAnaRunsOutOfMoves();

    await api.thenLuisWinsAndTheResultCannotChange();
  });

  it('should_accept_only_one_loss_when_both_players_report_no_moves_concurrently', async () => {
    await api.givenPlaying();

    await api.whenBothReportNoMoves();

    await api.thenOnlyTheFirstLossCounts();
  });

  it('should_ignore_late_report_when_nobody_polled_at_deadline', async () => {
    await api.givenPlaying();
    await api.whenTimeRunsOut();
  });

  it('should_return_same_result_when_abandonment_is_retried', async () => {
    await api.givenPlaying();
    await api.whenLeaderAbandons();
  });

  it('should_preserve_totals_when_reports_are_invalid_or_rounded', async () => {
    await api.givenPlaying();
    await api.whenInvalidReportsArrive();
  });
});
