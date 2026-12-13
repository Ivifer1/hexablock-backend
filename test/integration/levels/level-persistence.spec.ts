import { PersistenceTestAPI } from '../../support/integration/persistence/persistence-test-api.js';

describe('UC-005 levels with MongoDB', () => {
  let api: PersistenceTestAPI;

  beforeEach(async () => {
    api = await new PersistenceTestAPI().open();
  });

  afterEach(async () => {
    await api.close();
  });

  it('should_round_trip_and_list_levels_in_order_for_the_requested_game', async () => {
    // Arrange
    api.givenFitLevel('fit-001', 1, 'First level');

    // Act
    await api.whenLevelIsCreated();
    api.givenFitLevel('fit-002', 2, 'Second level');
    await api.whenLevelIsCreated();
    await api.whenLevelIsRead('fit-001');
    const loaded = api.levelResult();
    await api.whenLevelsAreListed('hexa-fit');
    const fitIds = api.listedLevelIds();
    await api.whenLevelsAreListed('hexa-sort');

    // Assert
    expect(loaded).toEqual({
      id: 'fit-001',
      gameId: 'hexa-fit',
      order: 1,
      name: { es: 'First level', en: 'First level' },
      board: { topology: 'hex-axial', cells: [[0, 0]] },
      sectionKey: 'fit',
    });
    expect(await api.persistedLevel('fit-001')).toEqual({
      id: 'fit-001',
      gameId: 'hexa-fit',
      order: 1,
      name: { es: 'First level', en: 'First level' },
      board: { topology: 'hex-axial', cells: [[0, 0]] },
      sectionKey: 'fit',
      section: {
        key: 'fit',
        payload: { pieces: [{ id: 'p1', cells: [[0, 0]] }], stars: [] },
      },
    });
    expect(fitIds).toEqual(['fit-001', 'fit-002']);
    expect(api.listedLevelIds()).toEqual([]);
  });

  it('should_preserve_existing_level_when_id_or_game_order_is_duplicated', async () => {
    // Arrange
    api.givenFitLevel('fit-original', 1, 'Original');
    await api.whenLevelIsCreated();

    // Act
    api.givenFitLevel('fit-original', 2, 'Replacement');
    const duplicateId = api.whenLevelIsCreated();
    api.givenFitLevel('fit-new', 1, 'Wrong order');
    const duplicateOrder = api.whenLevelIsCreated();

    // Assert
    await Promise.all([
      expect(duplicateId).rejects.toThrow('LEVEL_ID_TAKEN'),
      expect(duplicateOrder).rejects.toThrow('LEVEL_ORDER_TAKEN'),
    ]);
    await api.whenLevelIsRead('fit-original');
    expect(api.levelResult()).toMatchObject({
      id: 'fit-original',
      order: 1,
      name: { en: 'Original' },
    });
    await api.whenLevelsAreListed('hexa-fit');
    expect(api.listedLevelIds()).toEqual(['fit-original']);
  });

  it('should_reject_replacing_level_and_preserve_original_when_game_id_is_mutated', async () => {
    // Arrange
    api.givenFitLevel('fit-immutable', 1, 'Original Fit');
    await api.whenLevelIsCreated();
    api.givenSortLevel('fit-immutable', 1, 'Hijacked Sort');

    // Act
    const attempt = api.whenLevelIsReplaced();

    // Assert
    await expect(attempt).rejects.toThrow('LEVEL_NOT_FOUND');
    await api.whenLevelIsRead('fit-immutable');
    expect(api.levelResult()).toMatchObject({
      id: 'fit-immutable',
      gameId: 'hexa-fit',
      name: { en: 'Original Fit' },
    });
  });
});
