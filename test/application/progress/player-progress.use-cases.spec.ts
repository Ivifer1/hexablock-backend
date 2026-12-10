import { PlayerProgressTestAPI } from '../../support/progress/player-progress.test-api.js';

describe('Player progress application rules (UC-009)', () => {
  it.each([
    { game: 'hexa-lines', bestScore: 0 },
    { game: 'hexa-fit', bestScore: null },
    { game: 'hexa-sort', bestScore: null },
  ])(
    'should_return_empty_defaults_when_$game_has_no_saved_progress',
    async ({ game, bestScore }) => {
      // Given (Arrange)
      const api = new PlayerProgressTestAPI().givenNoSavedProgress(game);
      // When (Act)
      await api.whenProgressIsRead();
      // Then (Assert)
      expect(api.returnedProgress()).toEqual({
        gameId: game,
        bestScore,
        levels: [],
        updatedAt: null,
      });
      expect(api.submittedProgress()).toEqual([]);
      expect(api.requestedPlayer()).toBe('player-1');
    },
  );

  it('should_return_saved_progress_when_a_record_exists_for_the_game', async () => {
    // Given (Arrange)
    const api = new PlayerProgressTestAPI()
      .givenSavedProgressForTwoGames()
      .givenRequestedGame('hexa-lines');
    // When (Act)
    await api.whenProgressIsRead();
    // Then (Assert)
    expect(api.returnedProgress()).toEqual({
      gameId: 'hexa-lines',
      bestScore: 120,
      levels: [],
      updatedAt: '2026-11-25T00:00:00.000Z',
    });
    expect(api.returnedFields()).toEqual([
      'bestScore',
      'gameId',
      'levels',
      'updatedAt',
    ]);
    expect(api.submittedProgress()).toEqual([]);
  });

  it('should_return_all_saved_game_views_when_player_progress_is_listed', async () => {
    // Given (Arrange)
    const api = new PlayerProgressTestAPI().givenSavedProgressForTwoGames();
    // When (Act)
    await api.whenProgressIsListed();
    // Then (Assert)
    expect(api.listedProgress()).toEqual([
      {
        gameId: 'hexa-lines',
        bestScore: 120,
        levels: [],
        updatedAt: '2026-11-25T00:00:00.000Z',
      },
      {
        gameId: 'hexa-fit',
        bestScore: null,
        levels: [{ id: 'fit-001', completed: true, stars: 2, score: 90 }],
        updatedAt: '2026-11-25T00:00:00.000Z',
      },
    ]);
    expect(api.listedFields()).toEqual([
      ['bestScore', 'gameId', 'levels', 'updatedAt'],
      ['bestScore', 'gameId', 'levels', 'updatedAt'],
    ]);
    expect(api.requestedPlayer()).toBe('player-1');
    expect(api.submittedProgress()).toEqual([]);
  });

  it('should_return_the_retained_record_when_a_score_attempt_is_synced', async () => {
    // Given (Arrange)
    const api = new PlayerProgressTestAPI().givenScoreAttempt();
    // When (Act)
    await api.whenProgressIsSynced();
    // Then (Assert)
    expect(api.submittedProgress()).toEqual([
      { player: 'player-1', game: 'hexa-lines', bestScore: 80, levels: [] },
    ]);
    expect(api.returnedProgress()).toEqual({
      gameId: 'hexa-lines',
      bestScore: 120,
      levels: [],
      updatedAt: '2026-11-25T00:00:00.000Z',
    });
  });

  it('should_submit_known_levels_when_level_progress_is_synced', async () => {
    // Given (Arrange)
    const api = new PlayerProgressTestAPI().givenLevelAttempt();
    // When (Act)
    await api.whenProgressIsSynced();
    // Then (Assert)
    expect(api.submittedProgress()).toEqual([
      {
        player: 'player-1',
        game: 'hexa-fit',
        bestScore: null,
        levels: [{ id: 'fit-001', completed: true, stars: 2, score: 90 }],
      },
    ]);
    expect(api.returnedProgress().levels).toEqual([
      { id: 'fit-001', completed: true, stars: 1, score: 120 },
      { id: 'fit-002', completed: false, stars: 0, score: 30 },
    ]);
  });

  it.each([
    { reason: 'missing-score', field: 'bestScore' },
    { reason: 'score-with-levels', field: 'levels' },
    { reason: 'levels-with-score', field: 'bestScore' },
    { reason: 'sort-with-stars', field: 'levels.stars' },
    { reason: 'foreign-level', field: 'levels' },
  ] as const)(
    'should_reject_without_saving_when_progress_has_$reason',
    async ({ reason, field }) => {
      // Given (Arrange)
      const api = new PlayerProgressTestAPI().givenInvalidAttempt(reason);
      // When (Act)
      await api.whenProgressIsSynced();
      // Then (Assert)
      expect(api.error()).toEqual({ field });
      expect(api.submittedProgress()).toEqual([]);
    },
  );

  it('should_accept_zero_stars_when_sort_progress_is_synced', async () => {
    // Given (Arrange)
    const api = new PlayerProgressTestAPI().givenSortAttemptWithoutStars();
    // When (Act)
    await api.whenProgressIsSynced();
    // Then (Assert)
    expect(api.error()).toBeUndefined();
    expect(api.submittedProgress()).toEqual([
      {
        player: 'player-1',
        game: 'hexa-sort',
        bestScore: null,
        levels: [{ id: 'sort-001', completed: true, stars: 0, score: 90 }],
      },
    ]);
  });

  it('should_reject_without_saving_when_the_game_is_not_registered', async () => {
    // Given (Arrange)
    const api = new PlayerProgressTestAPI().givenInvalidAttempt('unknown-game');
    // When (Act)
    await api.whenProgressIsSynced();
    // Then (Assert)
    expect(api.error()).toEqual({ code: 'PROGRESS_GAME_NOT_FOUND' });
    expect(api.submittedProgress()).toEqual([]);
  });
});
