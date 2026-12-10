import { FitLevelTestAPI } from '../../support/levels/fit-level.test-api.js';

describe('Fit piece business rules', () => {
  // D12: retain the documented multi-piece example as a regression.
  it('should_accept_the_documented_fit_level_when_its_definition_is_validated', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI().givenDocumentedLevel();

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenLevelShouldBeAccepted();
  });

  // D12
  it('should_accept_pieces_with_unique_names_when_the_level_is_validated', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI().givenPiecesWithUniqueNames();

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenLevelShouldBeAccepted();
  });

  // D12
  it('should_reject_a_level_without_pieces_when_the_level_is_validated', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI().givenNoPieces();

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenFitDefinitionShouldBeRejected();
  });

  // D12
  it('should_reject_repeated_piece_names_when_the_level_is_validated', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI().givenPiecesWithRepeatedNames();

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenFitDefinitionShouldBeRejected();
  });

  // D13
  it('should_accept_a_connected_piece_with_its_origin_when_the_level_is_validated', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI().givenConnectedPieceWithOrigin();

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenLevelShouldBeAccepted();
  });

  // D13
  it('should_reject_an_empty_piece_when_the_level_is_validated', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI().givenEmptyPiece();

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenFitDefinitionShouldBeRejected();
  });

  // D13
  it('should_reject_a_piece_with_a_repeated_cell_when_the_level_is_validated', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI().givenPieceWithRepeatedCell();

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenFitDefinitionShouldBeRejected();
  });

  // D13
  it('should_reject_a_piece_without_its_origin_when_the_level_is_validated', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI().givenPieceWithoutOrigin();

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenFitDefinitionShouldBeRejected();
  });

  // D13
  it('should_reject_a_piece_with_incompatible_dimensions_when_the_level_is_validated', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI().givenPieceWithIncompatibleDimensions();

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenFitDefinitionShouldBeRejected();
  });

  // D13
  it('should_reject_a_disconnected_piece_when_the_level_is_validated', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI().givenDisconnectedPiece();

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenFitDefinitionShouldBeRejected();
  });

  // D14
  it('should_accept_pieces_whose_area_matches_the_board_when_the_level_is_validated', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI().givenPiecesCoverTheBoardArea();

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenLevelShouldBeAccepted();
  });

  // D14
  it('should_reject_pieces_smaller_than_the_board_when_the_level_is_validated', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI().givenPiecesSmallerThanBoardArea();

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenFitDefinitionShouldBeRejected();
  });

  // D14
  it('should_reject_pieces_larger_than_the_board_when_the_level_is_validated', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI().givenPiecesLargerThanBoardArea();

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenFitDefinitionShouldBeRejected();
  });
});
