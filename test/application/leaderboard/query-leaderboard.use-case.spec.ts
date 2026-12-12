import { describe, it } from 'vitest';
import { QueryRankingTestAPI } from '../../support/leaderboard/query-ranking.test-api.js';

describe('UC-011 Select a ranking scope', () => {
  it('should_read_the_variant_ranking_when_the_game_ranks_globally', async () => {
    // Given (Arrange)
    const ranking = new QueryRankingTestAPI().givenGameRanking();

    // When (Act)
    await ranking.whenRankingIsRequested();

    // Then (Assert)
    ranking.thenTheGameRankingShouldBeReturned();
  });

  it('should_read_the_level_ranking_when_the_level_belongs_to_the_game', async () => {
    // Given (Arrange)
    const ranking = new QueryRankingTestAPI().givenLevelRanking();

    // When (Act)
    await ranking.whenRankingIsRequested();

    // Then (Assert)
    ranking.thenTheLevelRankingShouldBeReturned();
  });

  it('should_reject_without_reading_scores_when_a_level_is_supplied_for_a_global_ranking', async () => {
    // Given (Arrange)
    const ranking = new QueryRankingTestAPI().givenLevelOnGameRanking();
    // When (Act)
    await ranking.whenRankingIsRequested();
    // Then (Assert)
    ranking.thenTheGlobalRankingShouldRejectALevel();
  });

  it('should_reject_without_reading_scores_when_a_required_level_is_omitted', async () => {
    // Given (Arrange)
    const ranking = new QueryRankingTestAPI().givenNoLevelOnLevelRanking();
    // When (Act)
    await ranking.whenRankingIsRequested();
    // Then (Assert)
    ranking.thenTheRequiredLevelShouldBeReported();
  });

  it('should_reject_without_reading_scores_when_the_level_does_not_exist', async () => {
    // Given (Arrange)
    const ranking = new QueryRankingTestAPI().givenMissingLevel();
    // When (Act)
    await ranking.whenRankingIsRequested();
    // Then (Assert)
    ranking.thenTheMissingLevelShouldBeRejected();
  });

  it('should_reject_without_reading_scores_when_the_level_belongs_to_another_game', async () => {
    // Given (Arrange)
    const ranking = new QueryRankingTestAPI().givenLevelFromAnotherGame();
    // When (Act)
    await ranking.whenRankingIsRequested();
    // Then (Assert)
    ranking.thenTheOtherGamesLevelShouldBeRejected();
  });

  it('should_reject_without_reading_scores_when_the_game_is_unknown', async () => {
    // Given (Arrange)
    const ranking = new QueryRankingTestAPI().givenUnknownGame();

    // When (Act)
    await ranking.whenRankingIsRequested();

    // Then (Assert)
    ranking.thenTheUnknownGameShouldBeRejected();
  });
});
