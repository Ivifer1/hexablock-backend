import { LeaderboardMother } from '../../support/leaderboard/leaderboard.mother.js';
import { PersistenceTestAPI } from '../../support/integration/persistence/persistence-test-api.js';

describe('UC-011 leaderboard query with MongoDB', () => {
  let api: PersistenceTestAPI;

  beforeEach(async () => {
    api = await new PersistenceTestAPI().open();
  });

  afterEach(async () => {
    await api.close();
  });

  it('should_filter_and_order_game_records_before_assigning_competition_ranks', async () => {
    // Arrange
    const request = LeaderboardMother.gameRanking();
    await api.givenGameLeaderboard();

    // Act
    await api.whenRankingIsRequested(
      request.gameId,
      request.levelId,
      request.limit,
    );

    // Assert
    expect(api.rankingResult().scope).toEqual({
      gameId: 'hexa-merge',
      levelId: null,
    });
    expect(api.rankingResult().entries.map(({ username }) => username)).toEqual(
      ['alice', 'bruno', 'carol'],
    );
    expect(api.rankingResult().entries.map(({ score }) => score)).toEqual([
      120, 120, 90,
    ]);
    expect(api.rankingResult().entries.map(({ rank }) => rank)).toEqual([
      1, 1, 3,
    ]);
    expect(await api.scoreCount()).toBe(5);
  });
});
