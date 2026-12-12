import { describe, it } from 'vitest';
import { RacingReportsTestAPI } from '../../support/matches/racing-reports.test-api.js';

describe('Simultaneous score reports', () => {
  it('should_keep_both_totals_and_award_the_frozen_leader_when_reports_race', async () => {
    const api = new RacingReportsTestAPI();

    await api.whenScoresRace();

    api.thenBothScoresRemain();

    await api.whenFrozenLeaderTriesToReopen();

    await api.thenFrozenLeaderWinsAtDeadline();
  });

  it('should_close_with_only_the_timely_score_when_a_retry_reaches_the_deadline', async () => {
    const api = new RacingReportsTestAPI().givenDeadlineDuringRetry();

    await api.whenScoresRace();

    api.thenOnlyTimelyScoreCounts();
  });
});
