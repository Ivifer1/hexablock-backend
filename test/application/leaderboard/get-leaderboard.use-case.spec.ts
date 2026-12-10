import { describe, it } from 'vitest';
import { RankingTestAPI } from '../../support/leaderboard/ranking.test-api.js';

describe('UC-011 Assign ranking positions', () => {
  it('should_share_rank_and_skip_occupied_places_when_score_and_time_are_tied', async () => {
    // Given (Arrange)
    const ranking = new RankingTestAPI().givenPlayersTiedOnScoreAndTime();

    // When (Act)
    await ranking.whenRankingIsRead();

    // Then (Assert)
    ranking.thenTiedPlayersShouldShareTheirPlace();
  });

  it('should_assign_distinct_positions_when_equal_scores_have_different_times', async () => {
    // Given (Arrange)
    const ranking =
      new RankingTestAPI().givenEqualScoresAchievedAtDifferentTimes();

    // When (Act)
    await ranking.whenRankingIsRead();

    // Then (Assert)
    ranking.thenEarlierAchievementsShouldHaveDistinctPlaces();
  });

  it('should_return_only_the_requested_prefix_when_places_are_limited', async () => {
    // Given (Arrange)
    const ranking = new RankingTestAPI()
      .givenPlayersTiedOnScoreAndTime()
      .givenOneRequestedPlace();

    // When (Act)
    await ranking.whenRankingIsRead();

    // Then (Assert)
    ranking.thenOnlyTheRequestedPlacesShouldBeReturned();
  });

  it('should_return_no_entries_when_no_scores_are_recorded', async () => {
    // Given (Arrange)
    const ranking = new RankingTestAPI().givenNoRecordedScores();

    // When (Act)
    await ranking.whenRankingIsRead();

    // Then (Assert)
    ranking.thenTheRankingShouldBeEmpty();
  });

  it('should_return_no_partial_ranking_when_the_read_fails', async () => {
    // Given (Arrange)
    const ranking = new RankingTestAPI()
      .givenPlayersTiedOnScoreAndTime()
      .givenRankingUnavailable();

    // When (Act)
    await ranking.whenRankingIsRead();

    // Then (Assert)
    ranking.thenTheUnavailableRankingShouldHaveNoPartialResult();
  });
});
