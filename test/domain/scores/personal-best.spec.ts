import { PersonalBestTestAPI } from '../../support/scores/personal-best.test-api.js';

describe('UC-010 PersonalBest model behavior', () => {
  it('should_keep_zero_and_its_time_when_it_is_the_first_score', () => {
    // Given (Arrange)
    const api = new PersonalBestTestAPI();

    // When (Act)
    api.whenFirstZeroScoreIsRecorded();

    // Then (Assert)
    expect(api.retainedRecord()).toEqual({
      playerId: 'player-1',
      gameId: 'score-game',
      levelId: null,
      score: 0,
      achievedAt: '2026-11-25T12:00:00.000Z',
    });
  });

  it.each([
    { condition: 'equal', score: 120 },
    { condition: 'lower', score: 80 },
  ])(
    'should_keep_the_original_score_and_time_when_the_attempt_is_$condition',
    ({ score }) => {
      // Given (Arrange)
      const api = new PersonalBestTestAPI();

      // When (Act)
      api.whenAttemptIsConsidered(score);

      // Then (Assert)
      expect(api.retainedRecord()).toEqual({
        playerId: 'player-1',
        gameId: 'score-game',
        levelId: null,
        score: 120,
        achievedAt: '2026-11-25T12:00:00.000Z',
      });
    },
  );

  it('should_preserve_ranking_and_player_when_the_score_improves', () => {
    // Given (Arrange)
    const api = new PersonalBestTestAPI().givenLevelRecord();

    // When (Act)
    api.whenAttemptIsConsidered(130);

    // Then (Assert)
    expect(api.retainedRecord()).toEqual({
      playerId: 'player-1',
      gameId: 'level-game',
      levelId: 'demo-001',
      score: 130,
      achievedAt: '2026-11-25T12:01:00.000Z',
    });
    expect(api.originalRecord()).toEqual({
      playerId: 'player-1',
      gameId: 'level-game',
      levelId: 'demo-001',
      score: 120,
      achievedAt: '2026-11-25T12:00:00.000Z',
    });
  });

  it('should_preserve_the_achievement_time_when_input_and_output_dates_are_mutated', () => {
    // Given (Arrange)
    const api = new PersonalBestTestAPI().givenAchievementDate();

    // When (Act)
    api.whenExternalDatesAreChanged();

    // Then (Assert)
    expect(api.achievementTime()).toBe('2026-11-25T12:00:00.000Z');
  });

  it.each([-1, 1.5, Number.MAX_SAFE_INTEGER + 1])(
    'should_reject_an_invalid_score_when_given_%s',
    (value) => {
      // Given (Arrange)
      const api = new PersonalBestTestAPI();

      // When (Act)
      api.whenScoreIsCreated(value);

      // Then (Assert)
      expect(api.errorCode()).toBe('INVALID_SCORE');
    },
  );
});
