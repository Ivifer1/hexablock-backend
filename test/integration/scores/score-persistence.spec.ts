import { PersistenceTestAPI } from '../../support/integration/persistence/persistence-test-api.js';

describe('UC-010 score retention with MongoDB', () => {
  let api: PersistenceTestAPI;

  beforeEach(async () => {
    api = await new PersistenceTestAPI().open();
  });

  afterEach(async () => {
    await api.close();
  });

  it('should_keep_the_highest_score_when_the_player_retries_a_game', async () => {
    // Arrange
    api.givenGameScore(130);

    // Act
    await api.whenScoreIsSubmitted();
    const first = api.scoreResult();
    api.givenGameScore(129);
    await api.whenScoreIsSubmitted();
    const retry = api.scoreResult();
    api.givenGameScore(140);
    await api.whenScoreIsSubmitted();
    const improved = api.scoreResult();

    // Assert
    expect(first).toMatchObject({
      personalBest: true,
      playerId: 'player-1',
      gameId: 'hexa-lines',
      score: 130,
    });
    expect(retry).toMatchObject({ personalBest: false, score: 130 });
    expect(improved).toMatchObject({ personalBest: true, score: 140 });
    expect(improved.achievedAt).toBe('2026-12-02T12:00:00.000Z');
    expect(await api.persistedScore('hexa-lines', null, 'player-1')).toEqual({
      gameId: 'hexa-lines',
      levelId: null,
      userId: 'player-1',
      score: 140,
      achievedAt: '2026-12-02T12:00:00.000Z',
    });
    expect(await api.scoreCount()).toBe(1);
  });

  it('should_keep_personal_bests_separate_when_player_game_or_level_differs', async () => {
    // Arrange
    api.givenFitLevel('fit-001', 1, 'First level');
    await api.whenLevelIsCreated();
    api.givenFitLevel('fit-002', 2, 'Second level');
    await api.whenLevelIsCreated();

    // Act
    api.givenGameScore(130);
    await api.whenScoreIsSubmitted();
    api.givenGameScore(130, 'player-2');
    await api.whenScoreIsSubmitted();
    api.givenGameScore(130, 'player-1', 'hexa-merge');
    await api.whenScoreIsSubmitted();
    api.givenLevelScore(10, 'level-player', 'fit-001');
    await api.whenScoreIsSubmitted();
    api.givenLevelScore(20, 'level-player', 'fit-002');
    await api.whenScoreIsSubmitted();

    // Assert
    expect(
      await api.persistedScore('hexa-lines', null, 'player-1'),
    ).toMatchObject({ score: 130 });
    expect(
      await api.persistedScore('hexa-lines', null, 'player-2'),
    ).toMatchObject({ score: 130 });
    expect(
      await api.persistedScore('hexa-merge', null, 'player-1'),
    ).toMatchObject({ score: 130 });
    expect(
      await api.persistedScore('hexa-fit', 'fit-001', 'level-player'),
    ).toMatchObject({ score: 10 });
    expect(
      await api.persistedScore('hexa-fit', 'fit-002', 'level-player'),
    ).toMatchObject({ score: 20 });
    expect(await api.scoreCount()).toBe(5);
  });
});
