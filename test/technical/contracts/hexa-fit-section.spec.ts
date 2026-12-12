import { FitLevelTestAPI } from '../../support/levels/fit-level.test-api.js';

describe('Fit level rules (FR-010, issue #29)', () => {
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
