import { BoardTestAPI } from '../../support/levels/board.test-api.js';
import { LevelValidationTestAPI } from '../../support/levels/level-validation.test-api.js';
import { LevelValuesTestAPI } from '../../support/levels/level-values.test-api.js';

describe('Level dataTypes (FR-010, issue #28)', () => {
  it.each([
    'schema version',
    'level id',
    'game id',
    'order',
    'count',
    'topology id',
    'section key',
    'name',
  ] as const)(
    'should_compare_by_value_when_matching_values_are_built (%s)',
    (kind) => {
      // Given (Arrange)
      const api = new LevelValuesTestAPI().givenMatchingValues(kind);
      // When (Act)
      api.whenValuesAreCompared();
      // Then (Assert)
      expect(api.observedOutcome()).toEqual({ accepted: true });
      expect(api.valuesAreEqual()).toBe(true);
    },
  );

  it.each([
    'level id',
    'game id',
    'order',
    'count',
    'topology id',
    'section key',
    'name',
  ] as const)('should_compare_unequal_when_values_differ (%s)', (kind) => {
    // Given (Arrange)
    const api = new LevelValuesTestAPI().givenDifferentValues(kind);
    // When (Act)
    api.whenValuesAreCompared();
    // Then (Assert)
    expect(api.observedOutcome()).toEqual({ accepted: true });
    expect(api.valuesAreEqual()).toBe(false);
  });

  it.each([0, 2, 1.5, NaN, Infinity])(
    'should_reject_schema_version_when_version_is_not_1 (%s)',
    (raw) => {
      // Given (Arrange)
      const api = new LevelValuesTestAPI().givenRawValue('schema version', raw);
      // When (Act)
      api.whenValueIsBuilt();
      // Then (Assert)
      expect(api.observedOutcome()).toEqual({
        accepted: false,
        code: 'INVALID_SCHEMA_VERSION',
      });
    },
  );

  it.each(['', 'Fit-003', 'fit_003', 'with space', ' fit-1'])(
    'should_reject_identifiers_when_format_is_invalid (%s)',
    (raw) => {
      // Given (Arrange)
      const levelId = new LevelValuesTestAPI().givenRawValue('level id', raw);
      const gameId = new LevelValuesTestAPI().givenRawValue('game id', raw);
      // When (Act)
      levelId.whenValueIsBuilt();
      gameId.whenValueIsBuilt();
      // Then (Assert)
      expect(levelId.observedOutcome()).toEqual({
        accepted: false,
        code: 'INVALID_LEVEL_ID',
      });
      expect(gameId.observedOutcome()).toEqual({
        accepted: false,
        code: 'INVALID_GAME_ID',
      });
    },
  );

  it.each([0, -1, 1.5, NaN, Infinity])(
    'should_reject_level_order_when_value_is_below_1_or_not_integer (%s)',
    (raw) => {
      // Given (Arrange)
      const api = new LevelValuesTestAPI().givenRawValue('order', raw);
      // When (Act)
      api.whenValueIsBuilt();
      // Then (Assert)
      expect(api.observedOutcome()).toEqual({
        accepted: false,
        code: 'INVALID_LEVEL_ORDER',
      });
    },
  );

  it.each([-1, 0.5, NaN, Infinity])(
    'should_reject_count_when_value_is_not_a_nonnegative_integer (%s)',
    (raw) => {
      // Given (Arrange)
      const api = new LevelValuesTestAPI().givenRawValue('count', raw);
      // When (Act)
      api.whenValueIsBuilt();
      // Then (Assert)
      expect(api.observedOutcome()).toEqual({
        accepted: false,
        code: 'INVALID_COUNT',
      });
    },
  );

  it.each([
    ['', 'Name'],
    ['Nombre', ''],
    ['  ', 'Name'],
    ['Nombre', '  '],
  ] as const)(
    'should_reject_level_name_when_a_language_is_blank (%s, %s)',
    (es, en) => {
      // Given (Arrange)
      const api = new LevelValuesTestAPI().givenRawValue('name', [es, en]);
      // When (Act)
      api.whenValueIsBuilt();
      // Then (Assert)
      expect(api.observedOutcome()).toEqual({
        accepted: false,
        code: 'INVALID_LEVEL_NAME',
      });
    },
  );

  it.each(['', '  '])(
    'should_reject_topology_and_section_keys_when_identifier_is_blank (%s)',
    (raw) => {
      // Given (Arrange)
      const topology = new LevelValuesTestAPI().givenRawValue(
        'topology id',
        raw,
      );
      const section = new LevelValuesTestAPI().givenRawValue(
        'section key',
        raw,
      );
      // When (Act)
      topology.whenValueIsBuilt();
      section.whenValueIsBuilt();
      // Then (Assert)
      expect(topology.observedOutcome()).toEqual({
        accepted: false,
        code: 'INVALID_TOPOLOGY_ID',
      });
      expect(section.observedOutcome()).toEqual({
        accepted: false,
        code: 'INVALID_SECTION_KEY',
      });
    },
  );

  it('should_preserve_original_text_when_name_is_valid', () => {
    // Given (Arrange)
    const unchanged = new LevelValuesTestAPI().givenNames(
      [' Nombre ', ' Name '],
      [' Nombre ', ' Name '],
    );
    const trimmed = new LevelValuesTestAPI().givenNames(
      [' Nombre ', ' Name '],
      ['Nombre', 'Name'],
    );
    // When (Act)
    unchanged.whenValuesAreCompared();
    trimmed.whenValuesAreCompared();
    // Then (Assert)
    expect(unchanged.valuesAreEqual()).toBe(true);
    expect(trimmed.valuesAreEqual()).toBe(false);
  });
});

describe('Board and coordinate rules (FR-010, issue #28)', () => {
  it.each(['all', 'first', 'last'])(
    'should_reject_coordinate_when_components_are_missing (%s)',
    (missing) => {
      // Given (Arrange)
      const api = new BoardTestAPI().givenMissingCoordinateComponents(missing);
      // When (Act)
      api.whenCoordinateIsBuilt();
      // Then (Assert)
      expect(api.observedOutcome()).toEqual({
        accepted: false,
        code: 'INVALID_COORDINATE',
      });
    },
  );

  it.each([Number.MAX_SAFE_INTEGER + 1, Number.MIN_SAFE_INTEGER - 1])(
    'should_reject_coordinate_when_a_component_is_unsafe (%s)',
    (value) => {
      // Given (Arrange)
      const api = new BoardTestAPI().givenCoordinate([value, 0]);
      // When (Act)
      api.whenCoordinateIsBuilt();
      // Then (Assert)
      expect(api.observedOutcome()).toEqual({
        accepted: false,
        code: 'INVALID_COORDINATE',
      });
    },
  );

  it.each([Number.MAX_SAFE_INTEGER, Number.MIN_SAFE_INTEGER])(
    'should_preserve_coordinate_when_components_are_safe_boundary_integers (%s)',
    (value) => {
      // Given (Arrange)
      const api = new BoardTestAPI()
        .givenCoordinate([value, 0])
        .givenOffset([0, 0]);
      // When (Act)
      api.whenCoordinateIsTranslated();
      // Then (Assert)
      expect(api.observedOutcome()).toEqual({ accepted: true });
      expect(api.translatedValues()).toEqual([value, 0]);
      expect(api.coordinateValues()).toEqual([value, 0]);
      expect(api.coordinateSize()).toBe(2);
    },
  );

  it.each([
    [Number.MAX_SAFE_INTEGER, 1],
    [Number.MIN_SAFE_INTEGER, -1],
  ])(
    'should_reject_translation_when_result_exceeds_safe_integer_range (%s, %s)',
    (value, step) => {
      // Given (Arrange)
      const api = new BoardTestAPI()
        .givenCoordinate([value, 0])
        .givenOffset([step, 0]);
      // When (Act)
      api.whenCoordinateIsTranslated();
      // Then (Assert)
      expect(api.observedOutcome()).toEqual({
        accepted: false,
        code: 'INVALID_COORDINATE',
      });
      expect(api.coordinateValues()).toEqual([value, 0]);
      expect(api.offsetValues()).toEqual([step, 0]);
    },
  );

  it('should_keep_coordinate_value_when_input_array_changes', () => {
    // Given (Arrange)
    const api = new BoardTestAPI();
    api.whenCoordinateIsBuilt();
    // When (Act)
    api.whenSourceCoordinateChanges();
    // Then (Assert)
    expect(api.coordinateValues()).toEqual([-2, 1, 0]);
    expect(api.coordinateSize()).toBe(3);
    expect(api.coordinateEquals([-2, 1])).toBe(false);
  });

  it.each([
    [0.5, 0],
    [NaN, 0],
    [Infinity, 0],
  ])(
    'should_reject_coordinate_when_a_component_is_not_an_integer (%j)',
    (...values) => {
      // Given (Arrange)
      const api = new BoardTestAPI().givenCoordinate(values);
      // When (Act)
      api.whenCoordinateIsBuilt();
      // Then (Assert)
      expect(api.observedOutcome()).toEqual({
        accepted: false,
        code: 'INVALID_COORDINATE',
      });
    },
  );

  it('should_translate_without_mutating_inputs_when_dimensions_match', () => {
    // Given (Arrange)
    const api = new BoardTestAPI()
      .givenCoordinate([-1, 2])
      .givenOffset([2, -1]);
    // When (Act)
    api.whenCoordinateIsTranslated();
    // Then (Assert)
    expect(api.translatedValues()).toEqual([1, 1]);
    expect(api.coordinateValues()).toEqual([-1, 2]);
    expect(api.offsetValues()).toEqual([2, -1]);
  });

  it('should_reject_translation_when_dimensions_differ', () => {
    // Given (Arrange)
    const api = new BoardTestAPI().givenCoordinate([0, 0]).givenOffset([1]);
    // When (Act)
    api.whenCoordinateIsTranslated();
    // Then (Assert)
    expect(api.observedOutcome()).toEqual({
      accepted: false,
      code: 'INVALID_COORDINATE',
    });
  });

  it.each([
    { condition: 'empty', cells: [] },
    {
      condition: 'duplicated_by_value',
      cells: [
        [0, 0],
        [0, 0],
      ],
    },
  ])('should_reject_board_when_cells_are_$condition', ({ cells }) => {
    // Given (Arrange)
    const api = new BoardTestAPI().givenBoardCells(cells);
    // When (Act)
    api.whenBoardIsBuilt();
    // Then (Assert)
    expect(api.observedOutcome()).toEqual({
      accepted: false,
      code: 'INVALID_BOARD',
    });
  });

  it('should_keep_board_cells_when_input_array_changes', () => {
    // Given (Arrange)
    const api = new BoardTestAPI();
    api.whenBoardIsBuilt();
    // When (Act)
    api.whenSourceBoardChanges();
    // Then (Assert)
    expect(api.boardValues()).toEqual({
      topology: 'hex-axial',
      cells: [[0, 0]],
    });
  });

  it('should_keep_board_cells_when_exposed_collection_is_changed', () => {
    // Given (Arrange)
    const api = new BoardTestAPI();
    api.whenBoardIsBuilt();
    // When (Act)
    api.whenExposedBoardCellsChange();
    // Then (Assert)
    expect(api.boardValues()).toEqual({
      topology: 'hex-axial',
      cells: [[0, 0]],
    });
  });

  it('should_keep_typed_field_values_when_level_is_created', () => {
    // Given (Arrange)
    const api = new LevelValidationTestAPI().givenBoard('hex-axial', [
      [0, 0],
      [1, 0],
    ]);
    // When (Act)
    api.whenLevelIsBuilt();
    // Then (Assert)
    expect(api.levelValues()).toEqual({
      id: 'fake-001',
      gameId: 'fake-game',
      order: 1,
      schemaVersion: 1,
      name: { es: 'Nivel de prueba', en: 'Test level' },
      board: {
        topology: 'hex-axial',
        cells: [
          [0, 0],
          [1, 0],
        ],
      },
      section: 'fake',
    });
  });
});

describe('Topology and common level rules (FR-010, issue #28)', () => {
  it('should_return_six_axial_neighbors_when_hex_topology_is_used', () => {
    // Given (Arrange)
    const api = new BoardTestAPI().givenCoordinate([2, -1]);
    // When (Act)
    api.whenHexNeighborsAreRequested();
    // Then (Assert)
    const observed = api.hexNeighbors();
    expect(observed.topology).toBe('hex-axial');
    expect(observed.size).toBe(2);
    expect(observed.cells).toHaveLength(6);
    expect(observed.cells).toEqual(
      expect.arrayContaining([
        [3, -1],
        [3, -2],
        [2, -2],
        [1, -1],
        [1, 0],
        [2, 0],
      ]),
    );
  });

  it('should_reject_level_and_section_lookup_when_no_game_is_registered', () => {
    // Given (Arrange)
    const validation = new LevelValidationTestAPI().givenNoRegisteredGames();
    const lookup = new LevelValidationTestAPI().givenNoRegisteredGames();
    // When (Act)
    validation.whenLevelIsValidated();
    lookup.whenSectionKeyIsRequested();
    // Then (Assert)
    expect(validation.observedOutcome()).toEqual({
      accepted: false,
      code: 'UNKNOWN_GAME',
    });
    expect(lookup.observedOutcome()).toEqual({
      accepted: false,
      code: 'UNKNOWN_GAME',
    });
  });

  it('should_reject_wrong_section_before_section_rules_when_key_does_not_match', () => {
    // Given (Arrange)
    const api = new LevelValidationTestAPI()
      .givenSection('other')
      .givenRejectingSection();
    // When (Act)
    api.whenLevelIsValidated();
    // Then (Assert)
    expect(api.observedOutcome()).toEqual({
      accepted: false,
      code: 'WRONG_LEVEL_SECTION',
    });
  });

  it('should_reject_unknown_topology_before_section_rules_when_geometry_is_not_registered', () => {
    // Given (Arrange)
    const api = new LevelValidationTestAPI()
      .givenBoard('unknown', [[0, 0]])
      .givenRejectingSection();
    // When (Act)
    api.whenLevelIsValidated();
    // Then (Assert)
    expect(api.observedOutcome()).toEqual({
      accepted: false,
      code: 'UNKNOWN_TOPOLOGY',
    });
  });

  it('should_reject_board_before_section_rules_when_coordinate_size_is_wrong', () => {
    // Given (Arrange)
    const api = new LevelValidationTestAPI()
      .givenBoard('hex-axial', [[0, 0], [1]])
      .givenRejectingSection();
    // When (Act)
    api.whenLevelIsValidated();
    // Then (Assert)
    expect(api.observedOutcome()).toEqual({
      accepted: false,
      code: 'INVALID_BOARD',
    });
  });

  it.each([
    { topology: 'hex-axial', cells: [[0, 0]] },
    {
      topology: 'hex-axial',
      cells: [
        [2, 0],
        [0, 0],
        [1, 0],
      ],
    },
    {
      topology: 'hex-axial',
      cells: [
        [0, 0],
        [1, -1],
      ],
    },
    { topology: 'fake-line', cells: [[2], [0], [1]] },
  ])(
    'should_accept_level_when_board_is_connected ($topology, $cells)',
    ({ topology, cells }) => {
      // Given (Arrange)
      const api = new LevelValidationTestAPI().givenBoard(topology, cells);
      // When (Act)
      api.whenLevelIsValidated();
      // Then (Assert)
      expect(api.observedOutcome()).toEqual({ accepted: true });
    },
  );

  it.each([
    {
      topology: 'hex-axial',
      cells: [
        [0, 0],
        [2, 0],
      ],
    },
    {
      topology: 'hex-axial',
      cells: [
        [0, 0],
        [1, 1],
      ],
    },
    { topology: 'fake-line', cells: [[0], [2]] },
  ])(
    'should_reject_level_when_board_cells_form_islands ($topology, $cells)',
    ({ topology, cells }) => {
      // Given (Arrange)
      const api = new LevelValidationTestAPI()
        .givenBoard(topology, cells)
        .givenRejectingSection();
      // When (Act)
      api.whenLevelIsValidated();
      // Then (Assert)
      expect(api.observedOutcome()).toEqual({
        accepted: false,
        code: 'BOARD_NOT_CONNECTED',
      });
    },
  );

  it('should_find_registered_section_when_game_id_has_the_registered_value', () => {
    // Given (Arrange)
    const api = new LevelValidationTestAPI().givenGame('fake-game');
    // When (Act)
    api.whenLevelIsValidated();
    // Then (Assert)
    expect(api.observedOutcome()).toEqual({ accepted: true });
    api.whenSectionKeyIsRequested();
    expect(api.observedOutcome()).toEqual({ accepted: true });
    expect(api.selectedSectionKey()).toBe('fake');
  });
});
