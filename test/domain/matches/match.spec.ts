import { describe, it } from 'vitest';
import { MatchTestAPI } from '../../support/matches/match.test-api.js';

describe('Three-minute match', () => {
  it('should_accept_a_lower_total_when_undo_advances_sequence', () => {
    const api = new MatchTestAPI().givenBothReady().givenReport('ana', 1, 90);

    api.whenReporting('ana', 2, 80);

    api.thenScores(80, 0).thenPlaying();
  });

  it('should_freeze_only_one_score_when_one_board_finishes', () => {
    const api = new MatchTestAPI()
      .givenBothReady()
      .givenReport('ana', 1, 90, true);

    api.whenReporting('luis', 1, 85);

    api.thenScores(90, 85).thenPlaying();
  });

  it('should_compare_retained_totals_when_both_boards_finish', () => {
    const api = new MatchTestAPI()
      .givenBothReady()
      .givenReport('ana', 1, 90, true);

    api.whenReporting('luis', 1, 85, true);

    api.thenScores(90, 85).thenWinner('ana');
  });

  it('should_draw_when_final_scores_are_equal', () => {
    const api = new MatchTestAPI()
      .givenBothReady()
      .givenReport('ana', 1, 45)
      .givenReport('luis', 1, 45)
      .givenTime(183000);

    api.whenSettled();

    api.thenScores(45, 45).thenDraw();
  });

  it('should_award_opponent_when_frozen_leader_abandons', () => {
    const api = new MatchTestAPI()
      .givenBothReady()
      .givenReport('ana', 1, 90, true)
      .givenReport('luis', 1, 10)
      .givenTime(4000);

    api.whenAbandoning('ana');

    api.thenScores(90, 10).thenWinner('luis');
  });

  it('should_accept_last_score_when_one_millisecond_remains', () => {
    const api = new MatchTestAPI().givenBothReady().givenTime(182999);

    api.whenReporting('ana', 1, 90);

    api.thenScores(90, 0).thenPlaying();
  });

  it('should_refuse_score_when_countdown_has_not_finished', () => {
    const api = new MatchTestAPI().givenBothReady().givenTime(2999);

    api.whenReporting('ana', 1, 90);

    api.thenConflictWithTotal(0);
  });

  it('should_keep_previous_total_when_report_arrives_at_deadline', () => {
    const api = new MatchTestAPI()
      .givenBothReady()
      .givenReport('ana', 1, 45)
      .givenTime(183000);

    api.whenReporting('ana', 2, 90);

    api.thenConflictWithTotal(45);
  });

  it('should_refuse_reopening_when_a_frozen_player_submits_again', () => {
    const api = new MatchTestAPI()
      .givenBothReady()
      .givenReport('ana', 1, 45, true);

    api.whenReporting('ana', 2, 90);

    api.thenConflictWithTotal(45);
  });
  it.each([1, 2])(
    'should_reject_changes_when_sequence_is_stale_or_reused_%i',
    (sequence) => {
      const api = new MatchTestAPI().givenBothReady().givenReport('ana', 2, 45);

      api.whenReporting('ana', sequence, 90);

      api.thenConflictWithTotal(45);
    },
  );
});
