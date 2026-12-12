import { describe, it } from 'vitest';
import { RacingReportsTestAPI } from '../../support/matches/racing-reports.test-api.js';

describe('Simultaneous score reports', () => {
  it('should_award_luis_when_both_run_out_of_moves_and_ana_reports_first', async () => {
    const api = new RacingReportsTestAPI().givenAnaReportsFirst();

    await api.whenBothReportNoMoves();

    api.thenOnlyFirstLossCounts('luis', 90, 0);
  });

  it('should_award_ana_when_both_run_out_of_moves_and_luis_reports_first', async () => {
    const api = new RacingReportsTestAPI().givenLuisReportsFirst();

    await api.whenBothReportNoMoves();

    api.thenOnlyFirstLossCounts('ana', 0, 85);
  });

  it('should_award_luis_immediately_when_ana_reports_no_moves_after_his_score', async () => {
    const api = new RacingReportsTestAPI();

    await api.whenScoresRace();

    api.thenLuisWinsWithBothScoresRetained();
  });

  it('should_preserve_the_verdict_when_the_loser_retries_and_time_runs_out', async () => {
    const api = new RacingReportsTestAPI();
    await api.givenAnaRanOutOfMoves();

    await api.whenAnaTriesToReopen();

    await api.thenLuisStillWinsAtDeadline();
  });

  it('should_close_with_only_the_timely_score_when_a_retry_reaches_the_deadline', async () => {
    const api = new RacingReportsTestAPI().givenDeadlineDuringRetry();

    await api.whenScoresRace();

    api.thenOnlyTimelyScoreCounts();
  });
});
