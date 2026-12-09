import { SortLevelTestAPI } from '../../support/levels/sort-level.test-api.js';

describe('Sort level rules (FR-010, issue #29)', () => {
  it('should_accept_the_documented_sort_level_when_its_section_matches_the_rules', () => {
    // Given (Arrange)
    const api = new SortLevelTestAPI().givenDocumentedLevel();
    // When (Act)
    api.whenLevelIsValidated();
    // Then (Assert)
    expect(api.observedOutcome()).toEqual({ accepted: true });
  });

  it.each([
    { value: 0, code: 'INVALID_SORT_SECTION' },
    { value: -1, code: 'INVALID_COUNT' },
    { value: 1.5, code: 'INVALID_COUNT' },
  ])('should_reject_sort_section_when_goal_is_$value', ({ value, code }) => {
    // Given (Arrange)
    const api = new SortLevelTestAPI().givenGoal(value);
    // When (Act)
    api.whenLevelIsValidated();
    // Then (Assert)
    expect(api.observedOutcome()).toEqual({ accepted: false, code });
  });

  it.each([
    { condition: 'fewer_than_two', colors: ['tone-1'] },
    {
      condition: 'repeated_even_when_two_distinct_remain',
      colors: ['tone-1', 'tone-2', 'tone-1'],
    },
  ])('should_reject_sort_section_when_colors_are_$condition', ({ colors }) => {
    // Given (Arrange)
    const api = new SortLevelTestAPI().givenColors(colors);
    // When (Act)
    api.whenLevelIsValidated();
    // Then (Assert)
    expect(api.observedOutcome()).toEqual({
      accepted: false,
      code: 'INVALID_SORT_SECTION',
    });
  });

  it.each([
    { min: 0, max: 9, code: 'INVALID_SORT_SECTION' },
    { min: 1, max: 10, code: 'INVALID_SORT_SECTION' },
    { min: 4, max: 3, code: 'INVALID_SORT_SECTION' },
    { min: 1.5, max: 9, code: 'INVALID_COUNT' },
    { min: 1, max: 8.5, code: 'INVALID_COUNT' },
  ])(
    'should_reject_sort_section_when_height_range_is_$min-$max',
    ({ min, max, code }) => {
      // Given (Arrange)
      const api = new SortLevelTestAPI().givenHeights(min, max);
      // When (Act)
      api.whenLevelIsValidated();
      // Then (Assert)
      expect(api.observedOutcome()).toEqual({ accepted: false, code });
    },
  );

  it.each([
    { condition: 'absent', seed: undefined },
    { condition: 'a_negative_integer', seed: -1 },
  ])('should_accept_sort_level_when_seed_is_$condition', ({ seed }) => {
    // Given (Arrange)
    const api = new SortLevelTestAPI().givenSeed(seed).givenHeights(9, 9);
    // When (Act)
    api.whenLevelIsValidated();
    // Then (Assert)
    expect(api.observedOutcome()).toEqual({ accepted: true });
  });

  it('should_reject_sort_level_when_seed_is_not_an_integer', () => {
    // Given (Arrange)
    const api = new SortLevelTestAPI().givenSeed(0.5);
    // When (Act)
    api.whenLevelIsValidated();
    // Then (Assert)
    expect(api.observedOutcome()).toEqual({
      accepted: false,
      code: 'INVALID_SORT_SECTION',
    });
  });

  it('should_reject_a_forged_section_when_only_the_sort_key_matches', () => {
    // Given (Arrange)
    const api = new SortLevelTestAPI().givenOnlyMatchingSectionKey();
    // When (Act)
    api.whenLevelIsValidated();
    // Then (Assert)
    expect(api.observedOutcome()).toEqual({
      accepted: false,
      code: 'WRONG_LEVEL_SECTION',
    });
  });

  it('should_reject_a_sparse_collection_when_input_is_colors', () => {
    // Given (Arrange)
    const api = new SortLevelTestAPI().givenSparseColors();
    // When (Act)
    api.whenLevelIsValidated();
    // Then (Assert)
    expect(api.observedOutcome()).toEqual({
      accepted: false,
      code: 'INVALID_SORT_SECTION',
    });
  });
});
