import { describe, expect, it } from 'vitest';
import { SeedTestAPI } from '../support/seed/seed.test-api.js';

describe('Sort seed behaviour', () => {
  it('should_validate_ten_levels_when_default_definitions_are_loaded', () => {
    // Given (Arrange)
    const seed = new SeedTestAPI();
    // When (Act)
    seed.whenDefinitionsAreValidated();
    // Then (Assert)
    expect(seed.definitionCount()).toBe(10);
    expect(seed.cellCounts()).toEqual([19, 18, 18, 17, 17, 16, 16, 15, 15, 14]);
  });
  it('should_insert_levels_when_the_catalog_is_empty', async () => {
    // Given (Arrange)
    const seed = new SeedTestAPI();
    // When (Act)
    await seed.whenSeedRuns();
    // Then (Assert)
    expect(seed.failed()).toBe(false);
    expect(seed.result()).toEqual({ inserted: 10, skipped: 0 });
    expect(seed.storedIds()).toHaveLength(10);
  });
  it('should_preserve_existing_content_when_replacement_is_disabled', async () => {
    // Given (Arrange)
    const seed = new SeedTestAPI().givenExistingLevels().givenOlderLevel();
    // When (Act)
    await seed.whenSeedRuns();
    // Then (Assert)
    expect(seed.result()).toEqual({ inserted: 0, skipped: 10 });
    expect(seed.storedName()).toBe('Previous');
  });
  it('should_replace_content_when_replacement_is_explicit', async () => {
    // Given (Arrange)
    const seed = new SeedTestAPI().givenExistingLevels().givenOlderLevel();
    // When (Act)
    await seed.whenSeedRuns(true);
    // Then (Assert)
    expect(seed.result()).toEqual({ inserted: 0, updated: 10, skipped: 0 });
    expect(seed.storedName()).toBe('First colours');
  });
  it('should_reject_an_order_conflict_when_another_level_occupies_the_order', async () => {
    // Given (Arrange)
    const seed = new SeedTestAPI().givenConflictingOrder();
    // When (Act)
    await seed.whenSeedRuns();
    // Then (Assert)
    expect(seed.failed()).toBe(true);
    expect(seed.result()).toBeNull();
    expect(seed.storedIds()).toEqual(['custom-sort']);
  });
  it('should_reject_an_unconfirmed_update_when_the_level_disappears', async () => {
    // Given (Arrange)
    const seed = new SeedTestAPI().givenLostReplacement();
    // When (Act)
    await seed.whenSeedRuns(true);
    // Then (Assert)
    expect(seed.failed()).toBe(true);
    expect(seed.result()).toBeNull();
    expect(seed.storedIds()).toEqual([]);
  });
  it('should_accept_a_duplicate_id_when_the_concurrent_insert_is_confirmed', async () => {
    // Given (Arrange)
    const seed = new SeedTestAPI().givenConcurrentInsert(true);
    // When (Act)
    await seed.whenSeedRuns();
    // Then (Assert)
    expect(seed.failed()).toBe(false);
    expect(seed.result()).toEqual({ inserted: 9, skipped: 1 });
    expect(seed.storedIds()).toHaveLength(10);
  });
  it('should_reject_a_duplicate_id_when_no_existing_record_can_be_confirmed', async () => {
    // Given (Arrange)
    const seed = new SeedTestAPI().givenConcurrentInsert(false);
    // When (Act)
    await seed.whenSeedRuns();
    // Then (Assert)
    expect(seed.failed()).toBe(true);
    expect(seed.result()).toBeNull();
    expect(seed.storedIds()).toEqual([]);
  });
  it('should_propagate_failure_when_the_repository_cannot_write', async () => {
    // Given (Arrange)
    const seed = new SeedTestAPI().givenUnavailableWrites();
    // When (Act)
    await seed.whenSeedRuns();
    // Then (Assert)
    expect(seed.failed()).toBe(true);
    expect(seed.result()).toBeNull();
    expect(seed.storedIds()).toEqual([]);
  });
});
