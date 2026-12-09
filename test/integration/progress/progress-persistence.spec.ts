import { PersistenceTestAPI } from '../../support/integration/persistence/persistence-test-api.js';

describe('UC-008 progress sync with MongoDB', () => {
  let api: PersistenceTestAPI;

  beforeEach(async () => {
    api = await new PersistenceTestAPI().open();
  });

  afterEach(async () => {
    await api.close();
  });

  it('should_preserve_the_best_score_and_isolate_user_and_game_progress', async () => {
    // Arrange
    api.givenProgressScore(90);

    // Act
    await api.whenProgressIsSynced();
    const first = api.progressResult();
    api.givenProgressScore(40);
    await api.whenProgressIsSynced();
    const stale = api.progressResult();
    api.givenProgressScore(120);
    await api.whenProgressIsSynced();
    const improved = api.progressResult();
    api.givenProgressScore(60, 'player-1', 'hexa-merge');
    await api.whenProgressIsSynced();
    api.givenProgressScore(70, 'player-2');
    await api.whenProgressIsSynced();
    await api.whenProgressIsRead('player-1', 'hexa-lines');

    // Assert
    expect(first).toEqual({
      gameId: 'hexa-lines',
      bestScore: 90,
      levels: [],
      updatedAt: '2026-12-02T12:00:00.000Z',
    });
    expect(stale.bestScore).toBe(90);
    expect(improved.bestScore).toBe(120);
    expect(api.progressResult().bestScore).toBe(120);
    expect(await api.persistedProgress('player-1', 'hexa-lines')).toEqual({
      userId: 'player-1',
      gameId: 'hexa-lines',
      bestScore: 120,
      levels: [],
      updatedAt: '2026-12-02T12:00:00.000Z',
    });
    expect(await api.persistedProgress('player-1', 'hexa-merge')).toMatchObject(
      { bestScore: 60 },
    );
    expect(await api.persistedProgress('player-2', 'hexa-lines')).toMatchObject(
      { bestScore: 70 },
    );
    expect(await api.progressGameIds('player-1')).toEqual([
      'hexa-lines',
      'hexa-merge',
    ]);
  });
});
