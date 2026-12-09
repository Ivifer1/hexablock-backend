import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { SeedMongoTestAPI } from '../support/seed/seed-mongo.test-api.js';

describe('Sort seed command with disposable MongoDB', () => {
  const seed = new SeedMongoTestAPI();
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
    expect(seed.stdout()).toContain('10 inserted');
    expect(seed.stderr()).toBe('');
    expect(await seed.storedIds()).toHaveLength(10);
    expect(await seed.operatorIndexesRemain()).toBe(true);
    // When (Act)
    await seed.whenSeedRuns();
    // Then (Assert)
    expect(seed.exitCode()).toBe(0);
    expect(seed.stdout()).toContain('0 inserted, 10 skipped');
    expect(await seed.storedIds()).toHaveLength(10);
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
    expect(seed.stderr()).toContain('sort-001');
    expect(await seed.storedIds()).toEqual(['custom-sort']);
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
      'Seeded Hexa Sort levels: 0 inserted, 10 skipped.',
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
      'Seeded Hexa Sort levels: 0 inserted, 10 updated, 0 skipped.',
    );
    expect(seed.stderr()).toBe('');
    expect(await seed.storedName()).toBe('First colours');
    expect(await seed.operatorIndexesRemain()).toBe(true);
    // Given (Arrange)
    await seed.givenOlderLevel();
    // When (Act)
    await seed.whenSeedRunsWithEnvironmentReplacement();
    // Then (Assert)
    expect(seed.exitCode()).toBe(0);
    expect(seed.stdout()).toBe(
      'Seeded Hexa Sort levels: 0 inserted, 10 updated, 0 skipped.',
    );
    expect(seed.stderr()).toBe('');
    expect(await seed.storedName()).toBe('First colours');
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
      'Set MONGODB_URI before running npm run seed:sort.',
    );
    expect(await seed.databaseSnapshot()).toBe(before);
  });
});
