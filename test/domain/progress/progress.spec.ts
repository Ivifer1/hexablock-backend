import { ProgressTestAPI } from '../../support/progress/progress.test-api.js';

describe('Progress rules (UC-008)', () => {
  it('should_start_with_zero_when_a_score_progress_record_is_created', () => {
    // Given (Arrange)
    const api = new ProgressTestAPI().givenScoreProgress();
    // When (Act)
    api.whenProgressIsCreated();
    // Then (Assert)
    expect(api.retainedProgress()).toEqual({
      gameId: 'hexa-lines',
      bestScore: 0,
      levels: [],
      updatedAt: '2026-11-25T00:00:00.000Z',
    });
  });

  it('should_have_no_global_score_when_level_progress_is_created', () => {
    // Given (Arrange)
    const api = new ProgressTestAPI().givenEmptyLevelProgress();
    // When (Act)
    api.whenProgressIsCreated();
    // Then (Assert)
    expect(api.retainedProgress()).toEqual({
      gameId: 'hexa-fit',
      bestScore: null,
      levels: [],
      updatedAt: '2026-11-25T00:00:00.000Z',
    });
  });

  it('should_reject_progress_when_a_level_has_more_than_three_stars', () => {
    // Given (Arrange)
    const api = new ProgressTestAPI().givenTooManyStars();
    // When (Act)
    api.whenProgressIsCreated();
    // Then (Assert)
    expect(api.errorCode()).toBe('INVALID_PROGRESS');
  });

  it('should_reject_progress_when_a_level_is_repeated', () => {
    // Given (Arrange)
    const api = new ProgressTestAPI().givenRepeatedLevel();
    // When (Act)
    api.whenProgressIsCreated();
    // Then (Assert)
    expect(api.errorCode()).toBe('INVALID_PROGRESS');
  });

  it.each([
    { order: 'forward', reverse: false, replay: false },
    { order: 'reverse', reverse: true, replay: false },
    { order: 'replayed', reverse: false, replay: true },
  ])(
    'should_keep_independent_improvements_when_devices_are_merged_$order',
    ({ reverse, replay }) => {
      // Given (Arrange)
      const api =
        new ProgressTestAPI().givenTwoDevicesWithIndependentImprovements();
      // When (Act)
      api.whenProgressIsMerged(reverse, replay);
      // Then (Assert)
      expect(api.retainedProgress()).toEqual({
        gameId: 'hexa-fit',
        bestScore: null,
        updatedAt: '2026-11-25T00:00:00.000Z',
        levels: expect.arrayContaining([
          { id: 'fit-001', completed: true, stars: 3, score: 120 },
          { id: 'fit-002', completed: false, stars: 0, score: 30 },
          { id: 'fit-003', completed: true, stars: 2, score: 40 },
        ]),
      });
      expect(api.retainedProgress().levels).toHaveLength(3);
      expect(api.originalProgress().levels).toEqual([
        { id: 'fit-001', completed: true, stars: 1, score: 120 },
        { id: 'fit-002', completed: false, stars: 0, score: 30 },
      ]);
    },
  );

  it.each([false, true])(
    'should_keep_the_larger_score_when_merge_is_reversed_%s',
    (reverse) => {
      // Given (Arrange)
      const api = new ProgressTestAPI().givenScoresFromTwoDevices();
      // When (Act)
      api.whenProgressIsMerged(reverse);
      // Then (Assert)
      expect(api.retainedProgress().bestScore).toBe(120);
    },
  );

  it.each(['player', 'game', 'model'] as const)(
    'should_reject_merge_when_the_%s_differs',
    (reason) => {
      // Given (Arrange)
      const api = new ProgressTestAPI().givenIncompatibleProgress(reason);
      // When (Act)
      api.whenProgressIsMerged();
      // Then (Assert)
      expect(api.errorCode()).toBe('INVALID_PROGRESS');
    },
  );

  it('should_preserve_saved_values_when_input_and_exposed_values_are_changed', () => {
    // Given (Arrange)
    const api = new ProgressTestAPI();
    // When (Act)
    api.whenSourceAndExposedValuesAreChanged();
    // Then (Assert)
    expect(api.retainedProgress()).toEqual({
      gameId: 'hexa-fit',
      bestScore: null,
      levels: [{ id: 'fit-001', completed: true, stars: 2, score: 90 }],
      updatedAt: '2026-11-25T00:00:00.000Z',
    });
  });
});
