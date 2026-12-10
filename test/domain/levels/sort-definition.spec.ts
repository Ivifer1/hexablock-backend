import { SortLevelTestAPI } from '../../support/levels/sort-level.test-api.js';

describe('Sort level definition business rules', () => {
  // D17
  it('should_accept_the_documented_sort_level_when_the_sort_definition_is_validated', () => {
    // Given (Arrange)
    const api = new SortLevelTestAPI().givenDocumentedLevel();

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenLevelShouldBeAccepted();
  });

  // D17
  it('should_accept_a_goal_of_one_cleared_stack_when_the_sort_definition_is_validated', () => {
    // Given (Arrange)
    const api = new SortLevelTestAPI().givenStackClearingGoal(1);

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenLevelShouldBeAccepted();
  });

  // D17
  it('should_reject_a_goal_of_zero_cleared_stacks_when_the_sort_definition_is_validated', () => {
    // Given (Arrange)
    const api = new SortLevelTestAPI().givenStackClearingGoal(0);

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenSortDefinitionShouldBeRejected();
  });

  // D17
  it('should_accept_two_distinct_available_piece_types_when_the_sort_definition_is_validated', () => {
    // Given (Arrange)
    const api = new SortLevelTestAPI().givenAvailablePieceTypes(2);

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenLevelShouldBeAccepted();
  });

  // D17
  it('should_reject_only_one_available_piece_type_when_the_sort_definition_is_validated', () => {
    // Given (Arrange)
    const api = new SortLevelTestAPI().givenAvailablePieceTypes(1);

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenSortDefinitionShouldBeRejected();
  });

  // D17
  it('should_reject_no_available_piece_types_when_the_sort_definition_is_validated', () => {
    // Given (Arrange)
    const api = new SortLevelTestAPI().givenAvailablePieceTypes(0);

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenSortDefinitionShouldBeRejected();
  });

  // D17
  it('should_reject_a_repeated_available_piece_type_even_when_two_distinct_types_remain_when_the_sort_definition_is_validated', () => {
    // Given (Arrange)
    const api = new SortLevelTestAPI()
      .givenAvailablePieceTypes(2)
      .givenAnAvailablePieceTypeIsRepeated();

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenSortDefinitionShouldBeRejected();
  });

  // D18
  it('should_accept_initial_stacks_of_height_one_when_the_sort_definition_is_validated', () => {
    // Given (Arrange)
    const api = new SortLevelTestAPI().givenInitialStackHeights({
      minimum: 1,
      maximum: 1,
    });

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenLevelShouldBeAccepted();
  });

  // D18
  it('should_accept_the_complete_valid_initial_height_range_when_the_sort_definition_is_validated', () => {
    // Given (Arrange)
    const api = new SortLevelTestAPI().givenInitialStackHeights({
      minimum: 1,
      maximum: 9,
    });

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenLevelShouldBeAccepted();
  });

  // D18
  it('should_accept_initial_stacks_of_height_nine_when_the_sort_definition_is_validated', () => {
    // Given (Arrange)
    const api = new SortLevelTestAPI().givenInitialStackHeights({
      minimum: 9,
      maximum: 9,
    });

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenLevelShouldBeAccepted();
  });

  // D18
  it('should_reject_an_initial_stack_height_of_zero_when_the_sort_definition_is_validated', () => {
    // Given (Arrange)
    const api = new SortLevelTestAPI().givenInitialStackHeights({
      minimum: 0,
      maximum: 9,
    });

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenSortDefinitionShouldBeRejected();
  });

  // D18
  it('should_reject_initial_stacks_that_already_reach_the_clearing_height_when_the_sort_definition_is_validated', () => {
    // Given (Arrange)
    const api = new SortLevelTestAPI().givenInitialStackHeights({
      minimum: 1,
      maximum: 10,
    });

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenSortDefinitionShouldBeRejected();
  });

  // D18
  it('should_reject_a_minimum_height_above_the_maximum_when_the_sort_definition_is_validated', () => {
    // Given (Arrange)
    const api = new SortLevelTestAPI().givenInitialStackHeights({
      minimum: 4,
      maximum: 3,
    });

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenSortDefinitionShouldBeRejected();
  });
});
