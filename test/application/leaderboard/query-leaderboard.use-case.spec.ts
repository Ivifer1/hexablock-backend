import { describe, expect, it } from 'vitest';
import { QueryRankingTestAPI } from '../../support/leaderboard/query-ranking.test-api.js';

describe('UC-011 Select a ranking scope', () => {
  it('should_read_the_variant_ranking_when_the_game_ranks_globally', async () => {
    // Given (Arrange)
    const ranking = new QueryRankingTestAPI().givenGameRanking();

    // When (Act)
    await ranking.whenRankingIsRequested();

    // Then (Assert)
    expect(ranking.requestedScope()).toEqual({
      gameId: 'hexa-merge',
      levelId: null,
    });
    expect(ranking.requestedLimit()).toBe(10);
    expect(ranking.resultSnapshot()).toEqual({
      scope: { gameId: 'hexa-merge', levelId: null },
      entries: [
        {
          username: 'alice',
          score: 120,
          achievedAt: '2026-11-01T10:00:00.000Z',
          rank: 1,
        },
      ],
    });
    expect(ranking.failureCode()).toBeNull();
  });

  it('should_read_the_level_ranking_when_the_level_belongs_to_the_game', async () => {
    // Given (Arrange)
    const ranking = new QueryRankingTestAPI().givenLevelRanking();

    // When (Act)
    await ranking.whenRankingIsRequested();

    // Then (Assert)
    expect(ranking.requestedScope()).toEqual({
      gameId: 'hexa-fit',
      levelId: 'fit-001',
    });
    expect(ranking.resultSnapshot()).toEqual({
      scope: { gameId: 'hexa-fit', levelId: 'fit-001' },
      entries: [
        {
          username: 'alice',
          score: 120,
          achievedAt: '2026-11-01T10:00:00.000Z',
          rank: 1,
        },
      ],
    });
    expect(ranking.failureCode()).toBeNull();
  });

  it.each([
    ['a_level_is_supplied_for_a_global_ranking', 'givenLevelOnGameRanking'],
    ['a_required_level_is_omitted', 'givenNoLevelOnLevelRanking'],
    ['the_level_does_not_exist', 'givenMissingLevel'],
    ['the_level_belongs_to_another_game', 'givenLevelFromAnotherGame'],
  ] as const)(
    'should_reject_without_reading_scores_when_%s',
    async (_reason, given) => {
      // Given (Arrange)
      const ranking = new QueryRankingTestAPI()[given]();

      // When (Act)
      await ranking.whenRankingIsRequested();

      // Then (Assert)
      expect(ranking.failureCode()).toBe('INVALID_RANKING_SCOPE');
      expect(ranking.resultSnapshot()).toBeNull();
      expect(ranking.requestedScope()).toBeNull();
    },
  );

  it('should_reject_without_reading_scores_when_the_game_is_unknown', async () => {
    // Given (Arrange)
    const ranking = new QueryRankingTestAPI().givenUnknownGame();

    // When (Act)
    await ranking.whenRankingIsRequested();

    // Then (Assert)
    expect(ranking.failureCode()).toBe('GAME_NOT_FOUND');
    expect(ranking.resultSnapshot()).toBeNull();
    expect(ranking.requestedScope()).toBeNull();
  });
});
