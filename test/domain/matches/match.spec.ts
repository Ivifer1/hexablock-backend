import { describe, it } from 'vitest';
import { MatchTestAPI } from '../../support/matches/match.test-api.js';

describe('Three-minute match', () => {
  it('should_accept_a_lower_total_when_undo_advances_sequence', () => {
    const api = new MatchTestAPI().givenBothReady().givenReport('ana', 1, 90);

    api.whenReporting('ana', 2, 80);

    api.thenScores(80, 0).thenPlaying();
  });

  it('should_award_luis_immediately_when_ana_runs_out_of_moves_while_ahead', () => {
    const api = new MatchTestAPI()
      .givenBothReady()
      .givenReport('luis', 1, 85)
      .givenNoMovesLeft('ana', 90);

    api.whenReportingFinalScore();

    api
      .thenScores(90, 85)
      .thenWinner('luis')
      .thenNeitherPlayerCanChangeTheResult();
  });

  it('should_award_ana_when_luis_runs_out_of_moves_while_ahead', () => {
    const api = new MatchTestAPI()
      .givenBothReady()
      .givenScores(3, 99)
      .givenNoMovesLeft('luis', 99);

    api.whenReportingFinalScore();

    api
      .thenScores(3, 99)
      .thenWinner('ana')
      .thenNeitherPlayerCanChangeTheResult();
  });

  it('should_award_luis_when_ana_runs_out_of_moves_while_behind', () => {
    const api = new MatchTestAPI()
      .givenBothReady()
      .givenScores(3, 99)
      .givenNoMovesLeft('ana', 3);

    api.whenReportingFinalScore();

    api
      .thenScores(3, 99)
      .thenWinner('luis')
      .thenNeitherPlayerCanChangeTheResult();
  });

  it('should_award_ana_when_luis_runs_out_of_moves_while_behind', () => {
    const api = new MatchTestAPI()
      .givenBothReady()
      .givenScores(99, 3)
      .givenNoMovesLeft('luis', 3);

    api.whenReportingFinalScore();

    api
      .thenScores(99, 3)
      .thenWinner('ana')
      .thenNeitherPlayerCanChangeTheResult();
  });

  it('should_award_luis_when_ana_runs_out_of_moves_with_equal_scores', () => {
    const api = new MatchTestAPI()
      .givenBothReady()
      .givenScores(20, 20)
      .givenNoMovesLeft('ana', 20);

    api.whenReportingFinalScore();

    api
      .thenScores(20, 20)
      .thenWinner('luis')
      .thenNeitherPlayerCanChangeTheResult();
  });

  it('should_award_ana_when_luis_runs_out_of_moves_with_equal_scores', () => {
    const api = new MatchTestAPI()
      .givenBothReady()
      .givenReport('ana', 1, 90)
      .givenNoMovesLeft('luis', 90);

    api.whenReportingFinalScore();

    api
      .thenScores(90, 90)
      .thenWinner('ana')
      .thenNeitherPlayerCanChangeTheResult();
  });

  it('should_award_luis_when_ana_runs_out_of_moves_before_either_scores', () => {
    const api = new MatchTestAPI().givenBothReady().givenNoMovesLeft('ana', 0);

    api.whenReportingFinalScore();

    api
      .thenScores(0, 0)
      .thenWinner('luis')
      .thenNeitherPlayerCanChangeTheResult();
  });

  it('should_award_ana_when_luis_runs_out_of_moves_before_either_scores', () => {
    const api = new MatchTestAPI().givenBothReady().givenNoMovesLeft('luis', 0);

    api.whenReportingFinalScore();

    api
      .thenScores(0, 0)
      .thenWinner('ana')
      .thenNeitherPlayerCanChangeTheResult();
  });

  it('should_award_the_higher_score_when_both_players_reach_the_deadline', () => {
    const api = new MatchTestAPI()
      .givenBothReady()
      .givenLastMillisecond()
      .givenScores(90, 85)
      .givenDeadline();

    api.whenSettled();

    api.thenScores(90, 85).thenWinner('ana');
  });

  it('should_award_luis_when_he_leads_at_the_deadline', () => {
    const api = new MatchTestAPI()
      .givenBothReady()
      .givenLastMillisecond()
      .givenScores(2, 50)
      .givenDeadline();

    api.whenSettled();

    api.thenScores(2, 50).thenWinner('luis');
  });

  it('should_draw_when_final_scores_are_equal', () => {
    const api = new MatchTestAPI()
      .givenBothReady()
      .givenLastMillisecond()
      .givenScores(45, 45)
      .givenDeadline();

    api.whenSettled();

    api.thenScores(45, 45).thenDraw();
  });

  it('should_award_opponent_when_leader_abandons', () => {
    const api = new MatchTestAPI()
      .givenBothReady()
      .givenReport('ana', 1, 90)
      .givenReport('luis', 1, 10)
      .givenTime(4000);

    api.whenAbandoning('ana');

    api.thenScores(90, 10).thenWinner('luis');
  });

  it('should_accept_last_score_when_one_millisecond_remains', () => {
    const api = new MatchTestAPI().givenBothReady().givenLastMillisecond();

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

  it('should_refuse_reopening_when_a_player_without_moves_submits_again', () => {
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
