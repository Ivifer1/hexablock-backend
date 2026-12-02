import { FitLevelTestAPI } from '../../support/levels/fit-level.test-api.js';

describe('Fit level rules (FR-010, issue #29)', () => {
  it('should_accept_the_documented_fit_level_when_its_section_matches_the_board', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI().givenDocumentedLevel();
    // When (Act)
    api.whenLevelIsValidated();
    // Then (Assert)
    expect(api.observedOutcome()).toEqual({ accepted: true });
  });

  it.each([
    { condition: 'empty', pieces: [] },
    {
      condition: 'repeated_by_value',
      pieces: [
        { id: 'same', at: [[0, 0]] },
        { id: 'same', at: [[0, 0]] },
      ],
    },
  ])(
    'should_reject_fit_pieces_when_the_piece_list_is_$condition',
    ({ pieces }) => {
      // Given (Arrange)
      const api = new FitLevelTestAPI().givenPieceList(pieces);
      // When (Act)
      api.whenLevelIsValidated();
      // Then (Assert)
      expect(api.observedOutcome()).toEqual({
        accepted: false,
        code: 'INVALID_FIT_SECTION',
      });
    },
  );

  it.each([
    { condition: 'empty', cells: [] },
    {
      condition: 'duplicated',
      cells: [
        [0, 0],
        [0, 0],
      ],
    },
    {
      condition: 'missing_origin',
      cells: [
        [1, 0],
        [2, 0],
      ],
    },
    { condition: 'misdimensioned', cells: [[0, 0], [1]] },
    {
      condition: 'disconnected',
      cells: [
        [0, 0],
        [2, 0],
      ],
    },
  ])('should_reject_fit_piece_when_cells_are_$condition', ({ cells }) => {
    // Given (Arrange)
    const api = new FitLevelTestAPI().givenPieceCells(cells);
    // When (Act)
    api.whenLevelIsValidated();
    // Then (Assert)
    expect(api.observedOutcome()).toEqual({
      accepted: false,
      code: 'INVALID_FIT_SECTION',
    });
  });

  it('should_reject_fit_section_when_piece_area_differs_from_board_area', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI().givenPieceAreaMismatch();
    // When (Act)
    api.whenLevelIsValidated();
    // Then (Assert)
    expect(api.observedOutcome()).toEqual({
      accepted: false,
      code: 'INVALID_FIT_SECTION',
    });
  });

  it.each([
    { condition: 'empty', entries: [] },
    { condition: 'one_threshold', entries: [[2, 6, 90]] },
    {
      condition: 'two_ordered_thresholds',
      entries: [
        [3, 3, 30],
        [2, 6, 90],
      ],
    },
    {
      condition: 'equal_limits',
      entries: [
        [3, 3, 30],
        [2, 3, 30],
      ],
    },
  ])('should_accept_fit_section_when_stars_has_$condition', ({ entries }) => {
    // Given (Arrange)
    const api = new FitLevelTestAPI().givenStarThresholds(entries);
    // When (Act)
    api.whenLevelIsValidated();
    // Then (Assert)
    expect(api.observedOutcome()).toEqual({ accepted: true });
  });

  it.each([
    { condition: 'an_invalid_award', entries: [[1, 2, 3]] },
    {
      condition: 'a_duplicate_award',
      entries: [
        [3, 3, 30],
        [3, 6, 90],
      ],
    },
    {
      condition: 'three_thresholds',
      entries: [
        [3, 3, 30],
        [2, 6, 90],
        [2, 6, 90],
      ],
    },
    { condition: 'zero_moves', entries: [[3, 0, 30]] },
    { condition: 'zero_seconds', entries: [[3, 3, 0]] },
    {
      condition: 'reversed_awards',
      entries: [
        [2, 6, 90],
        [3, 3, 30],
      ],
    },
    {
      condition: 'more_moves_for_three_stars',
      entries: [
        [3, 7, 30],
        [2, 6, 90],
      ],
    },
    {
      condition: 'more_seconds_for_three_stars',
      entries: [
        [3, 3, 91],
        [2, 6, 90],
      ],
    },
  ])('should_reject_fit_section_when_stars_has_$condition', ({ entries }) => {
    // Given (Arrange)
    const api = new FitLevelTestAPI().givenStarThresholds(entries);
    // When (Act)
    api.whenLevelIsValidated();
    // Then (Assert)
    expect(api.observedOutcome()).toEqual({
      accepted: false,
      code: 'INVALID_FIT_SECTION',
    });
  });

  it.each([
    { condition: 'connected', cells: [[0], [1]], outcome: { accepted: true } },
    {
      condition: 'disconnected',
      cells: [[0], [2]],
      outcome: { accepted: false, code: 'INVALID_FIT_SECTION' },
    },
  ])(
    'should_follow_the_resolved_topology_when_line_piece_is_$condition',
    ({ cells, outcome }) => {
      // Given (Arrange)
      const api = new FitLevelTestAPI().givenLineBoardWithPiece(cells);
      // When (Act)
      api.whenLevelIsValidated();
      // Then (Assert)
      expect(api.observedOutcome()).toEqual(outcome);
    },
  );

  it('should_reject_a_forged_section_when_only_the_fit_key_matches', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI().givenOnlyMatchingSectionKey();
    // When (Act)
    api.whenLevelIsValidated();
    // Then (Assert)
    expect(api.observedOutcome()).toEqual({
      accepted: false,
      code: 'WRONG_LEVEL_SECTION',
    });
  });

  it.each(['pieces', 'cells', 'thresholds'])(
    'should_reject_a_sparse_collection_when_input_is_%s',
    (collection) => {
      // Given (Arrange)
      const api = new FitLevelTestAPI().givenSparseCollection(collection);
      // When (Act)
      api.whenLevelIsValidated();
      // Then (Assert)
      expect(api.observedOutcome()).toEqual({
        accepted: false,
        code: 'INVALID_FIT_SECTION',
      });
    },
  );
});
