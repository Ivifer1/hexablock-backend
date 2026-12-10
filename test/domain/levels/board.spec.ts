import { LevelValidationTestAPI } from '../../support/levels/level-validation.test-api.js';

describe('Board definition business rules', () => {
  // D10
  it('should_accept_a_single_cell_board_when_the_level_is_validated', () => {
    // Given (Arrange)
    const api = new LevelValidationTestAPI().givenSingleCellBoard();

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenLevelShouldBeAccepted();
  });

  // D10
  it('should_accept_connected_hex_cells_when_the_level_is_validated', () => {
    // Given (Arrange)
    const api = new LevelValidationTestAPI().givenConnectedHexBoard();

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenLevelShouldBeAccepted();
  });

  // D10
  it('should_accept_connected_diagonal_hex_cells_when_the_level_is_validated', () => {
    // Given (Arrange)
    const api = new LevelValidationTestAPI().givenConnectedDiagonalHexBoard();

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenLevelShouldBeAccepted();
  });

  // D10
  it('should_accept_connected_cells_in_another_topology_when_the_level_is_validated', () => {
    // Given (Arrange)
    const api = new LevelValidationTestAPI().givenConnectedLineBoard();

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenLevelShouldBeAccepted();
  });

  // D10
  it('should_reject_separated_hex_cells_when_the_level_is_validated', () => {
    // Given (Arrange)
    const api = new LevelValidationTestAPI().givenSeparatedHexBoard();

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenDisconnectedBoardShouldBeRejected();
  });

  // D10
  it('should_reject_diagonally_separated_hex_cells_when_the_level_is_validated', () => {
    // Given (Arrange)
    const api = new LevelValidationTestAPI().givenDiagonallySeparatedHexBoard();

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenDisconnectedBoardShouldBeRejected();
  });

  // D10
  it('should_reject_separated_cells_in_another_topology_when_the_level_is_validated', () => {
    // Given (Arrange)
    const api = new LevelValidationTestAPI().givenSeparatedLineBoard();

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenDisconnectedBoardShouldBeRejected();
  });

  // D11
  it('should_reject_an_empty_board_when_the_level_is_validated', () => {
    // Given (Arrange)
    const api = new LevelValidationTestAPI().givenEmptyBoard();

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenInvalidBoardShouldBeRejected();
  });

  // D11
  it('should_reject_a_repeated_board_cell_when_the_level_is_validated', () => {
    // Given (Arrange)
    const api = new LevelValidationTestAPI().givenRepeatedBoardCell();

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenInvalidBoardShouldBeRejected();
  });
});
