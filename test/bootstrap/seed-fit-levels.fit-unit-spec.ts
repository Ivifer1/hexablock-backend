import { describe, expect, it } from 'vitest';
import { FitSeedTestAPI } from '../support/fit-seed/fit-seed.test-api.js';

describe('Fit seed behaviour', () => {
  it('should_validate_fifteen_levels_when_default_definitions_are_loaded', () => {
    // Given (Arrange)
    const seed = new FitSeedTestAPI();
    // When (Act)
    seed.whenDefinitionsAreValidated();
    // Then (Assert)
    expect(seed.definitionCount()).toBe(15);
    expect(seed.definitionIds()).toEqual([
      'fit-001',
      'fit-002',
      'fit-003',
      'fit-004',
      'fit-005',
      'fit-006',
      'fit-007',
      'fit-008',
      'fit-009',
      'fit-010',
      'fit-011',
      'fit-012',
      'fit-013',
      'fit-014',
      'fit-015',
    ]);
  });
  it('should_insert_levels_when_the_catalog_is_empty', async () => {
    // Given (Arrange)
    const seed = new FitSeedTestAPI();
    // When (Act)
    await seed.whenSeedRuns();
    // Then (Assert)
    expect(seed.failed()).toBe(false);
    expect(seed.result()).toEqual({ inserted: 15, skipped: 0 });
    expect(seed.storedIds()).toHaveLength(15);
  });
  it('should_preserve_existing_content_when_replacement_is_disabled', async () => {
    // Given (Arrange)
    const seed = new FitSeedTestAPI().givenExistingLevels().givenOlderLevel();
    // When (Act)
    await seed.whenSeedRuns();
    // Then (Assert)
    expect(seed.result()).toEqual({ inserted: 0, skipped: 15 });
    expect(seed.storedName()).toBe('Previous');
  });
  it('should_replace_content_when_replacement_is_explicit', async () => {
    // Given (Arrange)
    const seed = new FitSeedTestAPI().givenExistingLevels().givenOlderLevel();
    // When (Act)
    await seed.whenSeedRuns(true);
    // Then (Assert)
    expect(seed.result()).toEqual({ inserted: 0, updated: 15, skipped: 0 });
    expect(seed.storedName()).toBe('The Honeycomb');
  });
  it('should_reject_an_order_conflict_when_another_level_occupies_the_order', async () => {
    // Given (Arrange)
    const seed = new FitSeedTestAPI().givenConflictingOrder();
    // When (Act)
    await seed.whenSeedRuns();
    // Then (Assert)
    expect(seed.failed()).toBe(true);
    expect(seed.result()).toBeNull();
    expect(seed.storedIds()).toEqual(['custom-fit']);
  });
  it('should_reject_an_unconfirmed_update_when_the_level_disappears', async () => {
    // Given (Arrange)
    const seed = new FitSeedTestAPI().givenLostReplacement();
    // When (Act)
    await seed.whenSeedRuns(true);
    // Then (Assert)
    expect(seed.failed()).toBe(true);
    expect(seed.result()).toBeNull();
    expect(seed.storedIds()).toEqual([]);
  });
  it('should_accept_a_duplicate_id_when_the_concurrent_insert_is_confirmed', async () => {
    // Given (Arrange)
    const seed = new FitSeedTestAPI().givenConcurrentInsert(true);
    // When (Act)
    await seed.whenSeedRuns();
    // Then (Assert)
    expect(seed.failed()).toBe(false);
    expect(seed.result()).toEqual({ inserted: 14, skipped: 1 });
    expect(seed.storedIds()).toHaveLength(15);
  });
  it('should_reject_a_duplicate_id_when_no_existing_record_can_be_confirmed', async () => {
    // Given (Arrange)
    const seed = new FitSeedTestAPI().givenConcurrentInsert(false);
    // When (Act)
    await seed.whenSeedRuns();
    // Then (Assert)
    expect(seed.failed()).toBe(true);
    expect(seed.result()).toBeNull();
    expect(seed.storedIds()).toEqual([]);
  });
  it('should_propagate_failure_when_the_repository_cannot_write', async () => {
    // Given (Arrange)
    const seed = new FitSeedTestAPI().givenUnavailableWrites();
    // When (Act)
    await seed.whenSeedRuns();
    // Then (Assert)
    expect(seed.failed()).toBe(true);
    expect(seed.result()).toBeNull();
    expect(seed.storedIds()).toEqual([]);
  });
});
