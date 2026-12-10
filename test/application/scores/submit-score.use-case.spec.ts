import { SubmitScoreTestAPI } from '../../support/scores/submit-score.test-api.js';

describe('UC-010 Submit score application rules', () => {
  it('should_submit_a_game_scope_when_the_game_has_a_global_ranking', async () => {
    // Given (Arrange)
    const api = new SubmitScoreTestAPI();

    // When (Act)
    await api.whenScoreIsSubmitted();

    // Then (Assert)
    expect(api.rejection()).toBeUndefined();
    expect(api.submittedAttempts()).toEqual([
      { playerId: 'player-1', gameId: 'score-game', levelId: null, score: 130 },
    ]);
    expect(api.retainedResult()).toEqual({
      record: {
        playerId: 'player-1',
        gameId: 'score-game',
        levelId: null,
        score: 170,
        achievedAt: '2026-11-25T12:00:00.000Z',
      },
      personalBest: false,
    });
  });

  it('should_submit_a_level_scope_when_the_level_belongs_to_the_game', async () => {
    // Given (Arrange)
    const api = new SubmitScoreTestAPI().givenLevelAttempt();

    // When (Act)
    await api.whenScoreIsSubmitted();

    // Then (Assert)
    expect(api.rejection()).toBeUndefined();
    expect(api.submittedAttempts()).toEqual([
      {
        playerId: 'player-1',
        gameId: 'level-game',
        levelId: 'demo-001',
        score: 130,
      },
    ]);
    expect(api.retainedResult()).toEqual({
      record: {
        playerId: 'player-1',
        gameId: 'level-game',
        levelId: 'demo-001',
        score: 170,
        achievedAt: '2026-11-25T12:00:00.000Z',
      },
      personalBest: false,
    });
  });

  it('should_preserve_the_repository_outcome_when_the_attempt_is_a_new_record', async () => {
    // Given (Arrange)
    const api = new SubmitScoreTestAPI().givenNewPersonalBestResult();

    // When (Act)
    await api.whenScoreIsSubmitted();

    // Then (Assert)
    expect(api.retainedResult()).toEqual({
      record: {
        playerId: 'player-1',
        gameId: 'score-game',
        levelId: null,
        score: 130,
        achievedAt: '2026-11-25T12:01:00.000Z',
      },
      personalBest: true,
    });
  });

  it('should_reject_without_submitting_when_a_global_ranking_receives_a_level', async () => {
    // Given (Arrange)
    const api = new SubmitScoreTestAPI().givenGameAttemptWithLevel();

    // When (Act)
    await api.whenScoreIsSubmitted();

    // Then (Assert)
    expect(api.rejection()).toEqual({ field: 'levelId' });
    expect(api.submittedAttempts()).toEqual([]);
  });

  it('should_reject_without_submitting_when_a_level_ranking_has_no_level', async () => {
    // Given (Arrange)
    const api = new SubmitScoreTestAPI().givenLevelAttemptWithoutLevel();

    // When (Act)
    await api.whenScoreIsSubmitted();

    // Then (Assert)
    expect(api.rejection()).toEqual({ field: 'levelId' });
    expect(api.submittedAttempts()).toEqual([]);
  });

  it('should_reject_without_submitting_when_the_level_does_not_exist', async () => {
    // Given (Arrange)
    const api = new SubmitScoreTestAPI().givenMissingLevel();

    // When (Act)
    await api.whenScoreIsSubmitted();

    // Then (Assert)
    expect(api.rejection()).toEqual({ field: 'levelId' });
    expect(api.submittedAttempts()).toEqual([]);
  });

  it('should_reject_without_submitting_when_the_level_belongs_to_another_game', async () => {
    // Given (Arrange)
    const api = new SubmitScoreTestAPI().givenLevelFromAnotherGame();

    // When (Act)
    await api.whenScoreIsSubmitted();

    // Then (Assert)
    expect(api.rejection()).toEqual({ field: 'levelId' });
    expect(api.submittedAttempts()).toEqual([]);
  });

  it('should_reject_without_submitting_when_the_game_is_unknown', async () => {
    // Given (Arrange)
    const api = new SubmitScoreTestAPI().givenUnknownGame();

    // When (Act)
    await api.whenScoreIsSubmitted();

    // Then (Assert)
    expect(api.rejection()).toEqual({ code: 'GAME_NOT_FOUND' });
    expect(api.submittedAttempts()).toEqual([]);
  });
});
