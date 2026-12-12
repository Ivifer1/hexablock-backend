import { describe, it } from 'vitest';
import { MatchTestAPI } from '../../support/matches/match.test-api.js';

describe('Three-minute match', () => {
  it('should_accept_a_lower_score_when_ana_undoes_a_move', () => {
    const api = new MatchTestAPI()
      .givenBothReady()
      .givenAnaHasAcceptedScore(90)
      .givenAnaWillSubmitScore(80);

    api.whenAnaSubmitsScoreAfterUndo();

    api.thenScores(80, 0).thenPlaying();
  });

  it('should_award_luis_immediately_when_ana_runs_out_of_moves_while_ahead', () => {
    const api = new MatchTestAPI()
      .givenBothReady()
      .givenLuisHasAcceptedScore(85)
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
      .givenAnaHasAcceptedScore(90)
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
      .givenMatchIsAboutToEnd()
      .givenScores(90, 85)
      .givenTheMatchTimeHasExpired();

    api.whenTimeRunsOut();

    api.thenScores(90, 85).thenWinner('ana');
  });

  it('should_award_luis_when_he_leads_at_the_deadline', () => {
    const api = new MatchTestAPI()
      .givenBothReady()
      .givenMatchIsAboutToEnd()
      .givenScores(2, 50)
      .givenTheMatchTimeHasExpired();

    api.whenTimeRunsOut();

    api.thenScores(2, 50).thenWinner('luis');
  });

  it('should_draw_when_final_scores_are_equal', () => {
    const api = new MatchTestAPI()
      .givenBothReady()
      .givenMatchIsAboutToEnd()
      .givenScores(45, 45)
      .givenTheMatchTimeHasExpired();

    api.whenTimeRunsOut();

    api.thenScores(45, 45).thenDraw();
  });

  it('should_award_opponent_when_leader_abandons', () => {
    const api = new MatchTestAPI()
      .givenBothReady()
      .givenScores(90, 10)
      .givenMatchIsUnderway();

    api.whenAnaAbandonsTheMatch();

    api.thenScores(90, 10).thenWinner('luis');
  });

  it('should_accept_a_score_just_before_the_match_ends', () => {
    const api = new MatchTestAPI()
      .givenBothReady()
      .givenMatchIsAboutToEnd()
      .givenAnaWillSubmitScore(90);

    api.whenAnaSubmitsScore();

    api.thenScores(90, 0).thenPlaying();
  });

  it('should_keep_the_current_score_while_the_countdown_is_running', () => {
    const api = new MatchTestAPI()
      .givenBothReady()
      .givenCountdownIsStillRunning()
      .givenAnaWillSubmitScore(90);

    api.whenAnaSubmitsScore();

    api.thenAnaKeepsAcceptedScore(0);
  });

  it('should_keep_previous_total_when_report_arrives_at_deadline', () => {
    const api = new MatchTestAPI()
      .givenBothReady()
      .givenAnaHasAcceptedScore(45)
      .givenTheMatchTimeHasExpired()
      .givenAnaWillSubmitScore(90);

    api.whenAnaSubmitsScore();

    api.thenAnaKeepsAcceptedScore(45);
  });

  it('should_refuse_reopening_when_a_player_without_moves_submits_again', () => {
    const api = new MatchTestAPI()
      .givenBothReady()
      .givenAnaHasNoMovesWithScore(45)
      .givenAnaWillSubmitScore(90);

    api.whenAnaSubmitsScore();

    api.thenAnaKeepsAcceptedScore(45);
  });
  it('should_keep_the_accepted_score_when_an_older_result_arrives', () => {
    const api = new MatchTestAPI()
      .givenBothReady()
      .givenAnaHasAcceptedScore(45)
      .givenAnaWillSubmitScore(90);

    api.whenAnaReportsAnOlderResult();

    api.thenAnaKeepsAcceptedScore(45);
  });

  it('should_keep_the_accepted_score_when_the_same_result_is_reused', () => {
    const api = new MatchTestAPI()
      .givenBothReady()
      .givenAnaHasAcceptedScore(45)
      .givenAnaWillSubmitScore(90);

    api.whenAnaReusesTheSameResult();

    api.thenAnaKeepsAcceptedScore(45);
  });
});
