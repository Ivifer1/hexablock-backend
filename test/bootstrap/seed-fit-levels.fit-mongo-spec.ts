import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { FitSeedMongoTestAPI } from '../support/fit-seed/fit-seed-mongo.test-api.js';

describe('Fit seed command with disposable MongoDB', () => {
  const seed = new FitSeedMongoTestAPI();
  beforeAll(async () => {
    await seed.whenDatabaseStarts();
  });
  afterAll(async () => {
    await seed.whenDatabaseStops();
  });
  beforeEach(async () => {
    await seed.whenDatabaseIsReset();
  });

  it('should_preserve_operator_indexes_when_levels_are_seeded_and_reseeded', async () => {
    // Given (Arrange)
    await seed.givenPreparedLevelIndex();
    await seed.givenUnrelatedIndexes();
    // When (Act)
    await seed.whenSeedRuns();
    // Then (Assert)
    expect(seed.exitCode()).toBe(0);
    expect(seed.stdout()).toContain('15 inserted');
    expect(seed.stderr()).toBe('');
    expect(await seed.storedIds()).toHaveLength(15);
    expect(await seed.operatorIndexesRemain()).toBe(true);
    // When (Act)
    await seed.whenSeedRuns();
    // Then (Assert)
    expect(seed.exitCode()).toBe(0);
    expect(seed.stdout()).toContain('0 inserted, 15 skipped');
    expect(await seed.storedIds()).toHaveLength(15);
    expect(await seed.operatorIndexesRemain()).toBe(true);
  });
  it('should_fail_without_writes_when_the_required_level_index_is_missing', async () => {
    // Given (Arrange)
    await seed.givenUnrelatedIndexes();
    // When (Act)
    await seed.whenSeedRuns();
    // Then (Assert)
    expect(seed.exitCode()).toBe(1);
    expect(seed.stdout()).toBe('');
    expect(seed.stderr()).toContain('index');
    expect(await seed.storedIds()).toEqual([]);
    expect(await seed.operatorIndexesRemain()).toBe(true);
  });
  it('should_report_failure_when_another_id_occupies_a_required_order', async () => {
    // Given (Arrange)
    await seed.givenPreparedLevelIndex();
    await seed.givenConflictingOrder();
    // When (Act)
    await seed.whenSeedRuns();
    // Then (Assert)
    expect(seed.exitCode()).toBe(1);
    expect(seed.stdout()).toBe('');
    expect(seed.stderr()).toContain('fit-001');
    expect(await seed.storedIds()).toEqual(['custom-fit']);
  });
  it('should_leave_a_fresh_database_unchanged_when_no_level_index_exists', async () => {
    // Given (Arrange)
    const before = await seed.databaseSnapshot();
    // When (Act)
    await seed.whenSeedRuns();
    // Then (Assert)
    expect(seed.exitCode()).toBe(1);
    expect(seed.stdout()).toBe('');
    expect(seed.stderr()).toContain('index');
    expect(await seed.databaseSnapshot()).toBe(before);
  });
  it.each(['nonunique', 'sparse', 'partial', 'collated'] as const)(
    'should_leave_records_and_indexes_unchanged_when_the_index_is_%s',
    async (kind) => {
      // Given (Arrange)
      await seed.givenUnsuitableLevelIndex(kind);
      const before = await seed.databaseSnapshot();
      // When (Act)
      await seed.whenSeedRuns();
      // Then (Assert)
      expect(seed.exitCode()).toBe(1);
      expect(seed.stdout()).toBe('');
      expect(seed.stderr()).toContain('index');
      expect(await seed.databaseSnapshot()).toBe(before);
    },
  );
  it('should_preserve_customized_content_when_default_seeding_is_repeated', async () => {
    // Given (Arrange)
    await seed.givenPreparedLevelIndex();
    await seed.givenUnrelatedIndexes();
    await seed.whenSeedRuns();
    await seed.givenOlderLevel();
    const before = await seed.databaseSnapshot();
    // When (Act)
    await seed.whenSeedRuns();
    // Then (Assert)
    expect(seed.exitCode()).toBe(0);
    expect(seed.stdout()).toBe(
      'Seeded Hexa Fit levels: 0 inserted, 15 skipped.',
    );
    expect(seed.stderr()).toBe('');
    expect(await seed.databaseSnapshot()).toBe(before);
  });
  it('should_replace_persisted_content_when_either_explicit_control_is_used', async () => {
    // Given (Arrange)
    await seed.givenPreparedLevelIndex();
    await seed.givenUnrelatedIndexes();
    await seed.whenSeedRuns();
    await seed.givenOlderLevel();
    // When (Act)
    await seed.whenSeedRunsWithReplacement();
    // Then (Assert)
    expect(seed.exitCode()).toBe(0);
    expect(seed.stdout()).toBe(
      'Seeded Hexa Fit levels: 0 inserted, 15 updated, 0 skipped.',
    );
    expect(seed.stderr()).toBe('');
    expect(await seed.storedName()).toBe('The Honeycomb');
    expect(await seed.operatorIndexesRemain()).toBe(true);
    // Given (Arrange)
    await seed.givenOlderLevel();
    // When (Act)
    await seed.whenSeedRunsWithEnvironmentReplacement();
    // Then (Assert)
    expect(seed.exitCode()).toBe(0);
    expect(seed.stdout()).toBe(
      'Seeded Hexa Fit levels: 0 inserted, 15 updated, 0 skipped.',
    );
    expect(seed.stderr()).toBe('');
    expect(await seed.storedName()).toBe('The Honeycomb');
    expect(await seed.operatorIndexesRemain()).toBe(true);
  });
  it('should_preserve_the_configuration_error_when_the_database_uri_is_missing', async () => {
    // Given (Arrange)
    const before = await seed.databaseSnapshot();
    // When (Act)
    await seed.whenSeedRunsWithoutConfiguration();
    // Then (Assert)
    expect(seed.exitCode()).toBe(2);
    expect(seed.stdout()).toBe('');
    expect(seed.stderr()).toBe(
      'Set MONGODB_URI before running npm run seed:fit.',
    );
    expect(await seed.databaseSnapshot()).toBe(before);
  });
  it.each(['reversed', 'extra'] as const)(
    'should_reject_the_index_without_mutations_when_its_key_shape_is_%s',
    async (kind) => {
      // Given (Arrange)
      await seed.givenWrongIndexKeyShape(kind);
      const before = await seed.databaseSnapshot();
      // When (Act)
      await seed.whenSeedRuns();
      // Then (Assert)
      expect(seed.exitCode()).toBe(1);
      expect(seed.stdout()).toBe('');
      expect(seed.stderr()).toContain('index');
      expect(await seed.databaseSnapshot()).toBe(before);
    },
  );
  it('should_accept_the_required_index_when_its_name_is_custom', async () => {
    // Given (Arrange)
    await seed.givenCustomNamedSimpleIndex();
    // When (Act)
    await seed.whenSeedRuns();
    // Then (Assert)
    expect(seed.exitCode()).toBe(0);
    expect(seed.stdout()).toBe(
      'Seeded Hexa Fit levels: 15 inserted, 0 skipped.',
    );
    expect(seed.stderr()).toBe('');
    expect(await seed.storedIds()).toHaveLength(15);
  });
  it('should_preserve_unrelated_data_when_a_later_conflict_leaves_partial_writes', async () => {
    // Given (Arrange)
    await seed.givenPreparedLevelIndex();
    await seed.givenUnrelatedIndexes();
    await seed.givenPopulatedUnrelatedCollections();
    const unrelatedBefore = await seed.unrelatedSnapshot();
    // When (Act)
    await seed.whenSeedRuns();
    // Then (Assert)
    expect(seed.exitCode()).toBe(0);
    expect(await seed.unrelatedSnapshot()).toBe(unrelatedBefore);
    // Given (Arrange)
    await seed.givenLaterOrderConflict();
    // When (Act)
    await seed.whenSeedRuns();
    // Then (Assert)
    expect(seed.exitCode()).toBe(1);
    expect(seed.stdout()).toBe('');
    expect(seed.stderr()).toContain('fit-003');
    expect(seed.stderr()).toContain('Earlier writes may remain');
    expect(await seed.storedIds()).toContain('fit-001');
    expect(await seed.storedIds()).toContain('fit-002');
    expect(await seed.storedIds()).not.toContain('fit-003');
    expect(await seed.unrelatedSnapshot()).toBe(unrelatedBefore);
  });
});
